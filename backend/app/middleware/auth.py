"""JWT verification and role-based access control middleware."""

from functools import wraps

from flask import g, jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.extensions import db
from app.models.user import User


def get_current_user() -> User | None:
    """Return the authenticated User instance for the current request."""
    identity = get_jwt_identity()
    if identity is None:
        return None
    try:
        user_id = int(identity)
    except (TypeError, ValueError):
        return None
    if hasattr(g, "current_user") and g.current_user is not None and g.current_user.id == user_id:
        return g.current_user
    user = db.session.get(User, user_id)
    g.current_user = user
    return user


def role_required(*allowed_roles: str):
    """Protect a route with JWT verification and optional role enforcement."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user = get_current_user()
            if not user:
                return jsonify({"error": "Unauthorized", "message": "User account not found"}), 401
            if allowed_roles and user.role not in allowed_roles:
                return (
                    jsonify(
                        {
                            "error": "Forbidden",
                            "message": f"Access requires role: {', '.join(allowed_roles)}",
                        }
                    ),
                    403,
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator
