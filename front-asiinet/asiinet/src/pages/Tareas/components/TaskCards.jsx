import TaskServiceDetailsDisplay from "./TaskServiceDetailsDisplay";
import { formatTaskVisit } from "../../../../../../shared/taskVisitSlots.js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBan } from "@fortawesome/free-solid-svg-icons";

function TaskCards({ filteredTasks, pageTitle, isClient, getTaskStatusLabel, canClientEditTask, canClientCancelTask, handleCancelRequest, cancellingId, handleEdit, canDeleteTask, requestDelete, deletingId, onViewDetails }) {
  return (
              <div className="tasks-mobile-list" aria-label="Listado de tareas">
                {filteredTasks.map((task) => (
                  <article className="tasks-mobile-item" key={task.id}>
                    <div className="tasks-mobile-heading">
                      <div>
                        <p className="tasks-mobile-service">
                          {pageTitle.slice(0, -1)} n.º {task.number} · {task.service}
                        </p>
                        <h3>{task.client}</h3>
                      </div>
                      {isClient ? (
                        <span className={`tasks-status tasks-status-${String(task.status ?? "").toLowerCase().replaceAll(" ", "-")}`}>
                          {getTaskStatusLabel(task.status)}
                        </span>
                      ) : (
                        <span className={`tasks-status tasks-status-${task.status.toLowerCase().replaceAll(" ", "-")}`}>
                          {task.status}
                        </span>
                      )}
                    </div>

                    <dl className="tasks-mobile-summary">
                      <div>
                        <dt>Visita</dt>
                        <dd>{formatTaskVisit(task.visitDate, task.visitTimeSlot)}</dd>
                      </div>
                      {!isClient && (
                        <>
                          <div>
                            <dt>Prioridad</dt>
                            <dd>
                              <span className={`tasks-priority tasks-priority-${String(task.priority ?? "").toLowerCase()}`}>
                                {task.priority || "Sin asignar"}
                              </span>
                            </dd>
                          </div>
                          <div>
                            <dt>Finalización</dt>
                            <dd>{task.dueDate || "Sin fecha"}</dd>
                          </div>
                          <div>
                            <dt>Empleado asignado</dt>
                            <dd>{task.employee || "Sin asignar"}</dd>
                          </div>
                        </>
                      )}
                    </dl>

                    <div className="tasks-actions tasks-mobile-actions">
                      <TaskServiceDetailsDisplay task={task} onViewDetails={onViewDetails} />
                      {(isClient ? canClientEditTask(task) : true) && (
                        <button
                          type="button"
                          onClick={() => handleEdit(task)}
                          aria-label={`Editar tarea número ${task.number}`}
                        >
                          Editar
                        </button>
                      )}
                      {isClient && canClientCancelTask(task) && (
                        <button
                          className="tasks-cancel-request"
                          type="button"
                          onClick={(event) => handleCancelRequest(task, event)}
                          disabled={cancellingId === task.id}
                          aria-label={`Cancelar solicitud de servicio número ${task.number}`}
                        >
                          <FontAwesomeIcon icon={faBan} aria-hidden="true" />
                          {cancellingId === task.id ? "Cancelando..." : "Cancelar servicio"}
                        </button>
                      )}
                      {canDeleteTask && (
                        <button
                          className="tasks-delete"
                          type="button"
                          onClick={(event) => requestDelete(task, event)}
                          disabled={deletingId === task.id}
                          aria-label={`Eliminar tarea número ${task.number}`}
                        >
                          Eliminar
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
  );
}

export default TaskCards;
