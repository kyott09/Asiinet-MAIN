function TaskServiceDetailsDisplay({ task, onViewDetails }) {
  return (
    <button
      className="tasks-details-trigger"
      type="button"
      onClick={(event) => onViewDetails(task, event)}
      aria-label={`Ver detalles completos de la tarea número ${task.number ?? task.id}`}
    >
      <span aria-hidden="true">▶</span>
      Ver detalles
    </button>
  );
}

export default TaskServiceDetailsDisplay;
