import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleExclamation } from "@fortawesome/free-solid-svg-icons";

function TaskFieldError({ id, message }) {
  if (!message) return null;

  return (
    <span className="tasks-field-error" id={id} role="alert">
      <FontAwesomeIcon icon={faCircleExclamation} aria-hidden="true" />
      {message}
    </span>
  );
}

export default TaskFieldError;
