from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
import bcrypt 
from pydantic import BaseModel
from typing import List

from database import engine, SessionLocal, get_db
from models import Base, User, Ticket, Company
from ai import analyze_ticket, generate_fix

Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# --- PYDANTIC MODELS ---
class UserCreate(BaseModel):
    username: str
    password: str
    company: str
    access_code: str

class TicketCreate(BaseModel):
    title: str
    description: str

# --- HELPER FUNCTIONS ---
def verify_password(plain_password, hashed_password):
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == token).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid authentication")
    return user

# --- AUTH ENDPOINTS ---

@app.post("/users")
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    # 1. Check if username is taken
    if db.query(User).filter(User.username == user.username).first():
        raise HTTPException(status_code=400, detail="Username already taken")
    
    # 2. Check Company Status
    existing_company = db.query(Company).filter(Company.name == user.company).first()
    
    if existing_company:
        # --- CHANGE 1: Verify Code using BCRYPT (Secure) ---
        # We compare the plain text input vs the hashed code in DB
        if not bcrypt.checkpw(user.access_code.encode('utf-8'), existing_company.access_code.encode('utf-8')):
            raise HTTPException(status_code=403, detail="Wrong Access Code for this Company!")
            
    else:
        # --- CHANGE 2: Hash the Code before saving (Secure) ---
        hashed_code = bcrypt.hashpw(user.access_code.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        new_company = Company(name=user.company, access_code=hashed_code)
        db.add(new_company)
        db.commit()
    
    # 3. Create User (Password is already being hashed below)
    hashed_pw = bcrypt.hashpw(user.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    new_user = User(username=user.username, hashed_password=hashed_pw, company=user.company)
    db.add(new_user)
    db.commit()
    
    return {"message": "User created successfully"}

@app.post("/token")
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect credentials")
    return {"access_token": user.username, "token_type": "bearer"}

# --- TICKET ENDPOINTS ---

@app.post("/tickets")
def create_ticket(ticket: TicketCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ai_analysis = analyze_ticket(ticket.title, ticket.description)
    priority, category = "Medium", "General"
    
    if "," in ai_analysis:
        parts = ai_analysis.split(",")
        priority = parts[0].strip()
        category = parts[1].strip()

    new_ticket = Ticket(
        title=ticket.title,
        description=ticket.description,
        priority=priority,
        category=category,
        status="Open",
        company=user.company
    )
    db.add(new_ticket)
    db.commit()
    db.refresh(new_ticket)
    return new_ticket

@app.get("/tickets")
def get_tickets(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Ticket).filter(Ticket.company == user.company).all()

@app.delete("/tickets/{ticket_id}")
def delete_ticket(ticket_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id, Ticket.company == user.company).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    db.delete(ticket)
    db.commit()
    return {"message": "Ticket deleted"}

@app.patch("/tickets/{ticket_id}/resolve")
def resolve_ticket(ticket_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id, Ticket.company == user.company).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.status = "Resolved"
    db.commit()
    return {"message": "Resolved"}

@app.post("/tickets/{ticket_id}/solve")
def solve_ticket(ticket_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id, Ticket.company == user.company).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    solution = generate_fix(ticket.title, ticket.description)
    return {"solution": solution}