import { Link } from 'react-router-dom';

export function PageHeader({
  title,
  description,
  actionLabel,
  actionTo
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
}) {
  return (
    <div className="page-header">
      <div className="page-header-copy">
        <h2>{title}</h2>
        {description ? <p className="muted">{description}</p> : null}
      </div>
      {actionLabel && actionTo ? (
        <Link className="primary-button page-header-action" to={actionTo}>
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
