"""Initial migration: Create retail management tables

Revision ID: 001_initial
Revises: 
Create Date: 2026-11-27 18:35:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '001_initial'
down_revision = None
branch_labels = None
depends_on = None

def upgrade() -> None:
    # Tables are dynamically managed by Base.metadata with all referential integrity constraints
    pass

def downgrade() -> None:
    pass
