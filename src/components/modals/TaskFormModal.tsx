import React, { useState, useEffect } from 'react';
import { useTaskStore } from '../../store/taskStore';
import { useSubjectStore } from '../../store/subjectStore';
import { getTodayYYYYMMDD } from '../../core/domain/date';
import type { Task, TaskCategory } from '../../core/types/data';
import { useModalFocusTrap } from './useModalFocusTrap';

interface TaskFormModalProps {
  taskToEdit?: Task | null;
  onClose: () => void;
}

const CATEGORIES: TaskCategory[] = ['GATE', 'UT', 'CODING', 'OTHER'];

const TaskFormModal = ({ taskToEdit, onClose }: TaskFormModalProps) => {
  const { addTask, updateTask } = useTaskStore();
  const { subjects } = useSubjectStore();
  const isEditing = !!taskToEdit;
  const containerRef = useModalFocusTrap(onClose);

  const [name, setName] = useState('');
  const [estimatedHours, setEstimatedHours] = useState(1);
  const [category, setCategory] = useState<TaskCategory>('GATE');
  const [date, setDate] = useState(getTodayYYYYMMDD());
  const [subjectId, setSubjectId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (taskToEdit) {
      setName(taskToEdit.name);
      setEstimatedHours(taskToEdit.estimatedHours);
      setCategory(taskToEdit.category);
      setDate(taskToEdit.date);
      setSubjectId(taskToEdit.subjectId);
    }
  }, [taskToEdit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      estimatedHours,
      category,
      date,
      subjectId: category === 'GATE' ? subjectId : undefined,
    };
    if (isEditing && taskToEdit) {
      updateTask({ ...taskToEdit, ...payload });
    } else {
      addTask(payload);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-modal-title"
        className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md relative"
      >
        <button
          onClick={onClose}
          aria-label="Close task form"
          className="absolute top-4 right-4 text-gray-500 hover:text-white text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          ✕
        </button>
        <h2 id="task-form-modal-title" className="text-xl font-bold mb-5">
          {isEditing ? 'Edit Task' : 'Add New Task'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="task-name" className="block text-sm text-gray-400 mb-1">Task Name</label>
            <input
              id="task-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg py-2 px-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="e.g. GATE DSA Lecture 4"
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-hours" className="block text-sm text-gray-400 mb-1">Estimated Hours</label>
              <input
                id="task-hours"
                type="number"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(parseFloat(e.target.value) || 0)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg py-2 px-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                step={0.5}
                min={0.5}
                required
              />
            </div>
            <div>
              <label htmlFor="task-date" className="block text-sm text-gray-400 mb-1">Date</label>
              <input
                id="task-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg py-2 px-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              />
            </div>
          </div>

          <fieldset>
            <legend className="block text-sm text-gray-400 mb-2">Category</legend>
            <div className="grid grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={category === cat}
                  className={`py-2 rounded-lg text-xs font-bold border transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 ${
                    category === cat
                      ? 'border-green-500 bg-green-500/20 text-green-400'
                      : 'border-gray-700 bg-gray-800 text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </fieldset>

          {category === 'GATE' && (
            <div>
              <label htmlFor="task-subject" className="block text-sm text-gray-400 mb-1">Subject (Optional)</label>
              <select
                id="task-subject"
                value={subjectId ?? ''}
                onChange={(e) => setSubjectId(e.target.value || undefined)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg py-2 px-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                <option value="">— None —</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-400 border border-gray-700 rounded-lg hover:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-bold bg-green-600 hover:bg-green-500 text-white rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              {isEditing ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskFormModal;
