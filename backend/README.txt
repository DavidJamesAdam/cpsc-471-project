Steps to start server:
(On first setup. If intial setup complete, go to step 5)
1. Create virtual environment
  - Can either be done by:
    - Running "python -m venv venv" in command line or
    - (on Windows) CTRL + SHIFT + P or (on Mac) CMD + SHIFT + P (I think) to open command palette, search Python: Create environment
2. Activate virtual environment from command terminal
  - On Windows:
    .venv\Scripts\activate
  - On Mac
    source .venv/bin/activate
3. cd into /backend
4. Run 'pip install -r requirements.txt' in command terminal while in /backend directory
  - This will install all dependancies required
5. In /backend directory, run 'python -m uvicorn main:app --reload' in terminal (I think Mac is python3 -m uvicorn main:app --reload)

To update DB schema:
1. Run alembic revision --autogenerate -m "<some description>" in console
2. Then run alembic upgrade head in console

Technologies used:
- FastAPI: Our web framework
- Uvicorn: An ASGI server to run our FastAPI application
- SQLAlchemy: An ORM for database interactions
- psycopg2-binary: PostgreSQL adapter for Python
- Pydantic: For data validation and settings management
- python-dotenv: To load environment variables from a .env file

Resource for setting up database:
https://neon.com/guides/fastapi-overview

