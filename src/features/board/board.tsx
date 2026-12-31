"use client";

import {
  type Announcements,
  closestCorners,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  KeyboardCode,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { type KeyboardEventHandler, useState } from "react";
import { TodoCard } from "@/features/todos/todo-card";
import type { WeekStore } from "@/features/week/use-week";
import { type Todo, TODO_STATUSES, type TodoStatus } from "@/lib/types";

const STATUS_LABELS: Record<TodoStatus, string> = { todo: "할 일", doing: "진행 중", done: "완료" };

const isStatus = (id: unknown): id is TodoStatus => TODO_STATUSES.some((status) => status === id);

/**
 * Under the pointer, a card wins over the column around it. Above or below a column still counts as that column,
 * because columns can be short and the page scrolls while dragging. The keyboard has no pointer and uses distance.
 */
const detectCollision: CollisionDetection = (args) => {
  const pointer = args.pointerCoordinates;
  if (!pointer) return closestCorners(args);
  const hits = pointerWithin(args);
  if (hits.length > 0) {
    const cards = hits.filter((hit) => !isStatus(hit.id));
    return cards.length > 0 ? cards : hits;
  }
  return closestCorners({
    ...args,
    droppableContainers: args.droppableContainers.filter(({ id }) => {
      const rect = args.droppableRects.get(id);
      return isStatus(id) && rect && rect.left <= pointer.x && pointer.x <= rect.right;
    }),
  });
};

/** Left and right jump to the top of the neighbouring column. Up and down move within the column. */
const boardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const step = event.code === KeyboardCode.Right ? 1 : event.code === KeyboardCode.Left ? -1 : 0;
  if (step === 0) return sortableKeyboardCoordinates(event, args);
  event.preventDefault();
  const { over, active, droppableContainers, droppableRects } = args.context;
  const position = over ?? active;
  const from = isStatus(position?.id) ? position.id : (position?.data.current?.status as TodoStatus | undefined);
  const target = from && TODO_STATUSES[TODO_STATUSES.indexOf(from) + step];
  if (!target) return;
  const firstCard = droppableContainers
    .getEnabled()
    .filter((container) => !isStatus(container.id) && container.data.current?.status === target)
    .map((container) => droppableRects.get(container.id))
    .filter((rect) => rect !== undefined)
    .sort((a, b) => a.top - b.top)[0];
  const rect = firstCard ?? droppableRects.get(target);
  return rect && { x: rect.left, y: rect.top };
};

export function Board({ store }: { store: WeekStore }) {
  const { todos } = store.week;
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: boardCoordinates }),
  );
  const activeTodo = todos.find((todo) => todo.id === activeId);

  /** Describes a drop target: a column, or the card whose place is taken. */
  function locate(id: unknown): { status: TodoStatus; index: number } | null {
    if (isStatus(id)) return { status: id, index: todos.filter((todo) => todo.status === id).length };
    const target = todos.find((todo) => todo.id === id);
    if (!target) return null;
    const column = todos.filter((todo) => todo.status === target.status);
    return { status: target.status, index: column.indexOf(target) };
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    const target = over && over.id !== active.id ? locate(over.id) : null;
    if (target) void store.moveTodo(String(active.id), target.status, target.index);
  }

  const titleOf = (id: unknown) => todos.find((todo) => todo.id === id)?.title ?? "";
  const placeOf = (id: unknown) => {
    const target = locate(id);
    return target ? `${STATUS_LABELS[target.status]} 칸` : "칸 바깥";
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${titleOf(active.id)}을(를) 집었습니다.`,
    onDragOver: ({ over }) => `현재 위치: ${placeOf(over?.id)}`,
    onDragEnd: ({ active, over }) => `${titleOf(active.id)}을(를) ${placeOf(over?.id)}에 놓았습니다.`,
    onDragCancel: ({ active }) => `${titleOf(active.id)} 이동을 취소했습니다.`,
  };

  return (
    <DndContext
      id="board"
      sensors={sensors}
      collisionDetection={detectCollision}
      onDragStart={({ active }) => setActiveId(String(active.id))}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: "스페이스로 집고 방향키로 옮긴 뒤 스페이스로 놓습니다. Esc를 누르면 취소합니다.",
        },
      }}
    >
      <div className="grid items-start gap-4 md:grid-cols-3">
        {TODO_STATUSES.map((status) => (
          <Column
            key={status}
            status={status}
            todos={todos.filter((todo) => todo.status === status)}
            store={store}
          />
        ))}
      </div>
      {/* Only a picture of the card, so it is hidden from assistive technology. */}
      <DragOverlay dropAnimation={null}>
        {activeTodo && (
          <div inert>
            <TodoCard todo={activeTodo} store={store} handle={<Grip />} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

function Column({ status, todos, store }: { status: TodoStatus; todos: Todo[]; store: WeekStore }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      aria-label={STATUS_LABELS[status]}
      className={`min-h-40 rounded-2xl p-3 transition-colors ${isOver ? "bg-teal-100" : "bg-stone-200/60"}`}
    >
      <h3 className="mb-3 flex items-center justify-between px-1 text-sm font-semibold">
        {STATUS_LABELS[status]}
        <span className="font-normal text-stone-500">{todos.length}</span>
      </h3>
      <SortableContext items={todos.map((todo) => todo.id)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2">
          {todos.map((todo) => (
            <SortableTodo key={todo.id} todo={todo} store={store} />
          ))}
        </ul>
      </SortableContext>
    </section>
  );
}

function SortableTodo({ todo, store }: { todo: Todo; store: WeekStore }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: todo.id,
    data: { status: todo.status },
  });
  // The whole card can be dragged with a pointer. The keyboard listener is on the handle only, so that typing in
  // the card's edit form never starts a drag.
  const { onKeyDown, ...pointerListeners } = listeners ?? {};
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`cursor-grab ${isDragging ? "opacity-30" : ""}`}
      {...pointerListeners}
    >
      <TodoCard
        todo={todo}
        store={store}
        handle={
          <button
            ref={setActivatorNodeRef}
            {...attributes}
            onKeyDown={onKeyDown as KeyboardEventHandler | undefined}
            aria-label={`${todo.title} 이동`}
            className="-ml-1 rounded px-1 text-stone-400 hover:text-stone-700 focus-visible:ring-2 focus-visible:ring-teal-700/40 focus-visible:outline-none"
          >
            <Grip />
          </button>
        }
      />
    </li>
  );
}

function Grip() {
  return <span aria-hidden>⠿</span>;
}
