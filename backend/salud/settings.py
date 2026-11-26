import os
from pathlib import Path
from django.core.management.utils import get_random_secret_key

BASE = Path(__file__).resolve().parents[1]
SECRET_KEY = os.getenv("DJANGO_SECRET_KEY")
if not SECRET_KEY:
    key_file = BASE / ".clave-local"
    try:
        with key_file.open("x") as file:
            file.write(get_random_secret_key())
    except FileExistsError:
        pass
    SECRET_KEY = key_file.read_text()
ALLOWED_HOSTS = os.getenv("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,testserver").split(",")
DEMO_LOCAL = os.getenv("CESFAM_DEMO") == "1"
ROOT_URLCONF = "salud.urls"
INSTALLED_APPS = ["django.contrib.auth", "django.contrib.contenttypes", "django.contrib.sessions", "salud"]
MIDDLEWARE = ["django.middleware.security.SecurityMiddleware", "django.contrib.sessions.middleware.SessionMiddleware",
              "django.middleware.common.CommonMiddleware", "django.middleware.csrf.CsrfViewMiddleware",
              "django.contrib.auth.middleware.AuthenticationMiddleware"]
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": os.getenv("CESFAM_DB", BASE / "intranet.sqlite3"),
                         "OPTIONS": {"transaction_mode": "IMMEDIATE", "timeout": 30}}}
if os.getenv("PGDATABASE"):
    DATABASES["default"] = {"ENGINE": "django.db.backends.postgresql", "NAME": os.environ["PGDATABASE"],
                            "USER": os.getenv("PGUSER"), "PASSWORD": os.getenv("PGPASSWORD"),
                            "HOST": os.getenv("PGHOST", "localhost"), "PORT": os.getenv("PGPORT", "5432")}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
TIME_ZONE = "America/Santiago"
USE_TZ = True
SESSION_COOKIE_AGE = 1800
SESSION_SAVE_EVERY_REQUEST = True
