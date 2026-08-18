import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import type { Task, TaskCategory } from '../core/types/data';
import { getTodayYYYYMMDD } from '../core/domain/date';

interface TaskState {
  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'completed'>) => void;
  updateTask: (task: Task) => void;
  deleteTask: (id: string) => void;
  toggleTaskCompletion: (id: string) => void;
}

const today = getTodayYYYYMMDD();

const seedTasks: Task[] = [
  { id: uuidv4(), name: 'GATE DSA Lecture 1', category: 'GATE' as TaskCategory, estimatedHours: 1, date: today, completed: false },
  { id: uuidv4(), name: 'GATE DSA Lecture 2', category: 'GATE' as TaskCategory, estimatedHours: 1, date: today, completed: false },
  { id: uuidv4(), name: 'GATE DSA Lecture 3', category: 'GATE' as TaskCategory, estimatedHours: 1, date: today, completed: false },
  { id: uuidv4(), name: 'GATE DSA Problem Solving', category: 'GATE' as TaskCategory, estimatedHours: 1, date: today, completed: false },
  { id: uuidv4(), name: 'College UT Q&A', category: 'UT' as TaskCategory, estimatedHours: 1.5, date: today, completed: false },
  { id: uuidv4(), name: 'Coding Course Section', category: 'CODING' as TaskCategory, estimatedHours: 1, date: today, completed: false },
];

export const useTaskStore = create<TaskState>()(
  persist(
    (set) => ({
      tasks: seedTasks,
      addTask: (task) =>
        set((state) => ({
          tasks: [...state.tasks, { ...task, id: uuidv4(), completed: false }],
        })),
      updateTask: (updatedTask) =>
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)),
        })),
      deleteTask: (id) =>
        set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),
      toggleTaskCompletion: (id) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, completed: !t.completed } : t,
          ),
        })),
    }),
    { name: 'gate-war-room-tasks' },
  ),
);
