"""Authentication routes: citizen registration, login, and current user lookup."""

import re

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import create_access_token

from app.extensions import db
from app.middleware.auth import get_current_user, role_required
from app.models.user import User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name") or data.get("full_name") or "").strip()
    email = str(data.get("email") or "").strip().lower()
    password = str(data.get("password") or "")

    if len(name) < 2:
        return jsonify({"error": "Validation error", "message": "Name must be at least 2 characters"}), 400
    if not EMAIL_REGEX.match(email):
        return jsonify({"error": "Validation error", "message": "A valid email address is required"}), 400
    if len(password) < 6:
        return jsonify({"error": "Validation error", "message": "Password must be at least 6 characters"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Conflict", "message": "An account with this email already exists"}), 409

    user = User(name=name, email=email, role="citizen")
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    current_app.logger.info("Registered new citizen account: %s (id=%s)", user.email, user.id)
    token = create_access_token(identity=str(user.id))
    return jsonify({"access_token": token, "user": user.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email") or "").strip().lower()
    password = str(data.get("password") or "")

    if not email or not password:
        return jsonify({"error": "Validation error", "message": "Email and password are required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        current_app.logger.warning("Failed login attempt for email: %s", email)
        return jsonify({"error": "Unauthorized", "message": "Invalid email or password"}), 401

    current_app.logger.info("User signed in: %s (role=%s)", user.email, user.role)
    token = create_access_token(identity=str(user.id))
    return jsonify({"access_token": token, "user": user.to_dict()}), 200


@auth_bp.get("/me")
@role_required()
def me():
    user = get_current_user()
    return jsonify({"user": user.to_dict()}), 200
