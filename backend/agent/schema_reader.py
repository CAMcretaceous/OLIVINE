from sqlalchemy import inspect
from backend.database.connection import engine, init_db

class SchemaReader:
    @staticmethod
    def get_full_schema():
        """Reads live tables, columns, data types, primary keys, and foreign keys directly from SQLAlchemy metadata/inspector."""
        global engine
        from backend.database import connection
        if connection.engine is None:
            connection.init_db()
        active_engine = connection.engine

        inspector = inspect(active_engine)
        tables_data = {}
        relationships = []

        for table_name in inspector.get_table_names():
            columns = []
            pk_constraint = inspector.get_pk_constraint(table_name)
            pks = pk_constraint.get("constrained_columns", [])

            for col in inspector.get_columns(table_name):
                columns.append({
                    "name": col["name"],
                    "type": str(col["type"]),
                    "nullable": col.get("nullable", True),
                    "primary_key": col["name"] in pks,
                    "default": str(col.get("default", "")) if col.get("default") else None
                })

            fks = []
            for fk in inspector.get_foreign_keys(table_name):
                fks.append({
                    "constrained_columns": fk["constrained_columns"],
                    "referred_table": fk["referred_table"],
                    "referred_columns": fk["referred_columns"]
                })
                relationships.append({
                    "from_table": table_name,
                    "from_column": fk["constrained_columns"][0] if fk["constrained_columns"] else "",
                    "to_table": fk["referred_table"],
                    "to_column": fk["referred_columns"][0] if fk["referred_columns"] else ""
                })

            tables_data[table_name] = {
                "name": table_name,
                "columns": columns,
                "primary_keys": pks,
                "foreign_keys": fks
            }

        return {
            "tables": tables_data,
            "relationships": relationships
        }
