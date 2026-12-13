"""CivicFix Lite Flask application factory, logging, and error handlers."""

import logging
from logging.handlers import RotatingFileHandler
import os

from flask import Flask, jsonify
from flask_cors import CORS

from app.config import Config
from app.extensions import db, jwt
from app.models import *  # noqa: F401, F403


def _configure_logging(app: Flask) -> None:
    log_level = logging.DEBUG if app.debug else logging.INFO
    formatter = logging.Formatter("%(asctime)s [%(levelname)s] %(name)s - %(message)s")

    root_logger = logging.getLogger()
    root_logger.setLevel(log_level)

    if not root_logger.handlers:
        stream_handler = logging.StreamHandler()
        stream_handler.setFormatter(formatter)
        root_logger.addHandler(stream_handler)

    if not app.testing:
        log_dir = app.config.get("LOG_DIR", "logs")
        os.makedirs(log_dir, exist_ok=True)

        app_log_path = os.path.join(log_dir, "app.log")
        err_log_path = os.path.join(log_dir, "error.log")

        existing_paths = {
            getattr(h, "baseFilename", None) for h in root_logger.handlers
        }
        if os.path.abspath(app_log_path) not in existing_paths:
            app_handler = RotatingFileHandler(app_log_path, maxBytes=1_000_000, backupCount=3)
            app_handler.setLevel(logging.INFO)
            app_handler.setFormatter(formatter)
            root_logger.addHandler(app_handler)

        if os.path.abspath(err_log_path) not in existing_paths:
            err_handler = RotatingFileHandler(err_log_path, maxBytes=1_000_000, backupCount=3)
            err_handler.setLevel(logging.ERROR)
            err_handler.setFormatter(formatter)
            root_logger.addHandler(err_handler)

    app.logger.setLevel(log_level)


def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)

    _configure_logging(app)
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", "*")}},
        supports_credentials=True,
    )

    db.init_app(app)
    jwt.init_app(app)

    from app.routes.auth_routes import auth_bp
    from app.routes.complaint_routes import complaints_bp
    from app.routes.dashboard_routes import dashboard_bp
    from app.routes.health_routes import health_bp
    from app.routes.notification_routes import notifications_bp
    from app.routes.upload_routes import uploads_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(complaints_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(uploads_bp)
    app.register_blueprint(health_bp)

    with app.app_context():
        db.create_all()
        if app.config.get("AUTO_SEED", False):
            from app.seed import ensure_seeded

            ensure_seeded(upload_folder=app.config["UPLOAD_FOLDER"])

    @app.get("/")
    def root_index():
        return jsonify(
            {
                "service": "CivicFix Lite API",
                "status": "running",
                "health": "/api/health",
            }
        )

    @app.errorhandler(400)
    def handle_400(_err):
        return jsonify({"error": "Bad request", "message": "Invalid request payload"}), 400

    @app.errorhandler(404)
    def handle_404(_err):
        return jsonify({"error": "Not found", "message": "Requested resource does not exist"}), 404

    @app.errorhandler(413)
    def handle_413(_err):
        return jsonify({"error": "Payload too large", "message": "Uploaded file exceeds 5 MB limit"}), 413

    @app.errorhandler(500)
    def handle_500(err):
        app.logger.exception("Unhandled server error: %s", err)
        return jsonify({"error": "Internal server error", "message": "An unexpected error occurred"}), 500

    @jwt.unauthorized_loader
    def jwt_missing(reason):
        return jsonify({"error": "Unauthorized", "message": reason}), 401

    @jwt.invalid_token_loader
    def jwt_invalid(reason):
        return jsonify({"error": "Invalid token", "message": reason}), 401

    @jwt.expired_token_loader
    def jwt_expired(_header, _payload):
        return jsonify({"error": "Token expired", "message": "Please sign in again"}), 401

    return app
