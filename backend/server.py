from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'default-secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# LLM Configuration
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Categories definition
CATEGORIES = {
    "music": {
        "id": "music",
        "name": "Аранжирование музыки",
        "description": "Музыкальные идеи и аранжировки",
        "icon": "music"
    },
    "literature": {
        "id": "literature",
        "name": "Литературный аспект",
        "description": "Либреттология, Семантика",
        "icon": "book-open"
    },
    "mythology": {
        "id": "mythology",
        "name": "Мифология",
        "description": "Исторические параллели",
        "icon": "globe"
    },
    "directing": {
        "id": "directing",
        "name": "Режиссура и сценография",
        "description": "Сценические решения",
        "icon": "clapperboard"
    },
    "costumes": {
        "id": "costumes",
        "name": "Костюмы и декорации",
        "description": "Визуальное оформление",
        "icon": "palette"
    },
    "vocal": {
        "id": "vocal",
        "name": "Вокальные техники",
        "description": "Арии, речитативы, вокальные приёмы",
        "icon": "mic"
    },
    "conducting": {
        "id": "conducting",
        "name": "Дирижёрская интерпретация",
        "description": "Темпы, динамика, оркестровый баланс",
        "icon": "wand"
    },
    "acoustics": {
        "id": "acoustics",
        "name": "Акустика и звукорежиссура",
        "description": "Звуковое пространство оперы",
        "icon": "volume-2"
    }
}

# Models
class UserRegister(BaseModel):
    email: str
    password: str
    name: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str

class TokenResponse(BaseModel):
    token: str
    user: UserResponse

class QuestionCreate(BaseModel):
    title: str
    content: str
    category: str

class QuestionUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None

class Question(BaseModel):
    id: str
    title: str
    content: str
    category: str
    user_id: str
    created_at: str
    updated_at: str

class GenerateIdeasRequest(BaseModel):
    category: str
    context: str

class GenerateIdeasResponse(BaseModel):
    ideas: str

# Auth helpers
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Auth endpoints
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(data: UserRegister):
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": data.email,
        "password": hash_password(data.password),
        "name": data.name,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id)
    return TokenResponse(
        token=token,
        user=UserResponse(id=user_id, email=data.email, name=data.name)
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not verify_password(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"])
    return TokenResponse(
        token=token,
        user=UserResponse(id=user["id"], email=user["email"], name=user["name"])
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user = Depends(get_current_user)):
    return UserResponse(id=user["id"], email=user["email"], name=user["name"])

# Categories endpoints
@api_router.get("/categories")
async def get_categories():
    return list(CATEGORIES.values())

@api_router.get("/categories/{category_id}")
async def get_category(category_id: str):
    if category_id not in CATEGORIES:
        raise HTTPException(status_code=404, detail="Category not found")
    return CATEGORIES[category_id]

# Questions CRUD
@api_router.post("/questions", response_model=Question)
async def create_question(data: QuestionCreate, user = Depends(get_current_user)):
    if data.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category")
    
    now = datetime.now(timezone.utc).isoformat()
    question = {
        "id": str(uuid.uuid4()),
        "title": data.title,
        "content": data.content,
        "category": data.category,
        "user_id": user["id"],
        "created_at": now,
        "updated_at": now
    }
    await db.questions.insert_one(question)
    return Question(**{k: v for k, v in question.items() if k != "_id"})

@api_router.get("/questions", response_model=List[Question])
async def get_questions(
    category: Optional[str] = None, 
    limit: int = 100,
    skip: int = 0,
    user = Depends(get_current_user)
):
    query = {"user_id": user["id"]}
    if category:
        query["category"] = category
    questions = await db.questions.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return questions

@api_router.get("/questions/{question_id}", response_model=Question)
async def get_question(question_id: str, user = Depends(get_current_user)):
    question = await db.questions.find_one(
        {"id": question_id, "user_id": user["id"]}, {"_id": 0}
    )
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    return question

@api_router.put("/questions/{question_id}", response_model=Question)
async def update_question(question_id: str, data: QuestionUpdate, user = Depends(get_current_user)):
    question = await db.questions.find_one({"id": question_id, "user_id": user["id"]})
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if data.title is not None:
        update_data["title"] = data.title
    if data.content is not None:
        update_data["content"] = data.content
    
    await db.questions.update_one({"id": question_id}, {"$set": update_data})
    updated = await db.questions.find_one({"id": question_id}, {"_id": 0})
    return Question(**updated)

@api_router.delete("/questions/{question_id}")
async def delete_question(question_id: str, user = Depends(get_current_user)):
    result = await db.questions.delete_one({"id": question_id, "user_id": user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Question not found")
    return {"message": "Question deleted"}

# AI Ideas Generation
@api_router.post("/generate-ideas", response_model=GenerateIdeasResponse)
async def generate_ideas(data: GenerateIdeasRequest, user = Depends(get_current_user)):
    if data.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category")
    
    category_info = CATEGORIES[data.category]
    
    system_prompts = {
        "music": """Вы — эксперт по музыкальному аранжированию и оркестровке в контексте театра и оперы. 
        Генерируйте творческие идеи для музыкальных решений, оркестровых приёмов, тембральных сочетаний и драматургии музыки.""",
        
        "literature": """Вы — эксперт по либреттологии, семантике и литературным аспектам театра и оперы.
        Генерируйте идеи для развития текстовой драматургии, семантических связей, либретто и поэтических решений.""",
        
        "mythology": """Вы — эксперт по мифологии и историческим параллелям в театральном искусстве.
        Генерируйте идеи для мифологических интерпретаций, исторических аллюзий и архетипических образов.""",
        
        "directing": """Вы — эксперт по режиссуре и сценографии.
        Генерируйте идеи для мизансцен, пространственных решений, работы с актёрами и визуальной концепции спектакля.""",
        
        "costumes": """Вы — эксперт по костюмам и декорациям в театре.
        Генерируйте идеи для визуального оформления, костюмных решений, декораций и создания атмосферы.""",
        
        "vocal": """Вы — эксперт по вокальным техникам в опере.
        Генерируйте идеи для вокальных интерпретаций: арий, речитативов, ансамблей, каденций. 
        Учитывайте типы голосов (сопрано, меццо, тенор, баритон, бас), технику бельканто, драматическую экспрессию.""",
        
        "conducting": """Вы — эксперт по дирижёрской интерпретации оперных произведений.
        Генерируйте идеи для темповых решений, агогики, динамических контрастов, баланса между оркестром и певцами,
        фразировки, артикуляции и общей драматургической концепции музыкального прочтения.""",
        
        "acoustics": """Вы — эксперт по акустике и звукорежиссуре оперных постановок.
        Генерируйте идеи для акустического баланса, размещения оркестра, микрофонных техник,
        пространственного звука, работы с реверберацией и созданием звуковой атмосферы спектакля."""
    }
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"ideas-{user['id']}-{uuid.uuid4()}",
            system_message=system_prompts.get(data.category, system_prompts["directing"])
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(
            text=f"""На основе следующего контекста, предложите 3-5 творческих идей для развития концепции.

Категория: {category_info['name']}
Контекст: {data.context}

Пожалуйста, предложите конкретные, применимые идеи для театральной постановки."""
        )
        
        response = await chat.send_message(user_message)
        return GenerateIdeasResponse(ideas=response)
        
    except Exception as e:
        logging.error(f"AI generation error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate ideas")

@api_router.get("/")
async def root():
    return {"message": "Theatrum Laboratorium API"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
