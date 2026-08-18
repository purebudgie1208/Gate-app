import { useState } from 'react';
import { useTaskStore } from '../store/taskStore';
import { getTodayYYYYMMDD } from '../core/domain/date';
import type { Task } from '../core/types/data';
import TaskFormModal from './modals/TaskFormModal';

const CATEGORY_BADGE: Record<string, string> = {
  GATE: 'bg-green-500/20 text-green-400 border border-green-500/30',
  UT: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
  CODING: 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30',
  OTHER: 'bg-gray-500/20 text-gray-400 border border-gray-500/30',
};

const TaskManager = () => {
  const { tasks, toggleTaskCompletion, deleteTask } = useTaskStore();
  const today = getTodayYYYYMMDD();
  const todaysTasks = tasks.filter((t) => t.date === today);

  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const plannedHours = todaysTasks.reduce((s, t) => s + t.estimatedHours, 0);
  const completedHours = todaysTasks.reduce((s, t) => (t.completed ? s + t.estimatedHours : s), 0);
  const progressPct = plannedHours > 0 ? (completedHours / plannedHours) * 100 : 0;

  const openEdit = (task: Task) => {
    setEditingTask(task);
    setShowForm(true);
  };

  const openAdd = () => {
    setEditingTask(null);
    setShowForm(true);
  };

  return (
    <section aria-label="Today's task list" className="bg-gray-900 rounded-xl border border-gray-800">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold">Today's Mission</h2>
          <p className="text-xs text-gray-500 mt-0.5">{today}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-gray-500">Progress</p>
            <p className="font-mono text-sm" aria-label={`${completedHours.toFixed(1)} of ${plannedHours.toFixed(1)} hours completed`}>
              <span className="text-green-400">{completedHours.toFixed(1)}h</span>
              <span className="text-gray-600"> / </span>
              <span className="text-white">{plannedHours.toFixed(1)}h</span>
            </p>
          </div>
          <button
            id="btn-add-task"
            onClick={openAdd}
            aria-label="Add new task"
            className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-sm font-bold rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-900"
          >
            + Add Task
          </button>
        </div>
      </div>

      {/* PROGRESS BAR */}
      <div
        className="w-full h-1 bg-gray-800"
        role="progressbar"
        aria-valuenow={Math.round(progressPct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Today's progress: ${Math.round(progressPct)}%`}
      >
        <div
          className="h-1 bg-green-500 transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* TASK LIST */}
      <ul className="divide-y divide-gray-800" aria-label="Today's tasks">
        {todaysTasks.length === 0 && (
          <li className="p-8 text-center text-gray-600">
            <p className="text-4xl mb-2" aria-hidden="true">📋</p>
            <p>No tasks for today. Add one to get started.</p>
          </li>
        )}
        {todaysTasks.map((task) => (
          <li
            key={task.id}
            className={`group flex items-center gap-3 px-5 py-4 transition-colors ${
              task.completed ? 'opacity-60' : 'hover:bg-gray-800/50'
            }`}
          >
            {/* Checkbox */}
            <input
              type="checkbox"
              id={`task-${task.id}`}
              checked={task.completed}
              onChange={() => toggleTaskCompletion(task.id)}
              aria-label={`Mark "${task.name}" as ${task.completed ? 'incomplete' : 'complete'}`}
              className="w-5 h-5 flex-shrink-0 rounded border-gray-600 bg-gray-800 text-green-500 cursor-pointer accent-green-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-900"
            />

            {/* Task info */}
            <div className="flex-1 min-w-0">
              <label
                htmlFor={`task-${task.id}`}
                className={`font-medium cursor-pointer ${
                  task.completed ? 'line-through text-gray-600' : 'text-white'
                }`}
              >
                {task.name}
              </label>
              <p className="text-xs text-gray-600 mt-0.5">{task.estimatedHours}h estimated</p>
            </div>

            {/* Category badge */}
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${CATEGORY_BADGE[task.category]}`}
              aria-label={`Category: ${task.category}`}
            >
              {task.category}
            </span>

            {/* Edit / Delete
                Mobile: always visible (no hover on touch).
                Desktop (sm+): hidden until row hovered OR button focused. */}
            <div className="flex gap-1 flex-shrink-0 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
              <button
                onClick={() => openEdit(task)}
                aria-label={`Edit task: ${task.name}`}
                className="text-xs text-gray-500 hover:text-white px-2 py-1.5 rounded hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                Edit
              </button>
              <button
                onClick={() => deleteTask(task.id)}
                aria-label={`Delete task: ${task.name}`}
                className="text-xs text-gray-500 hover:text-red-400 px-2 py-1.5 rounded hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                Del
              </button>
            </div>
          </li>
        ))}
      </ul>

      {/* FORM MODAL */}
      {showForm && (
        <TaskFormModal
          taskToEdit={editingTask}
          onClose={() => {
            setShowForm(false);
            setEditingTask(null);
          }}
        />
      )}
    </section>
  );
};

export default TaskManager;
