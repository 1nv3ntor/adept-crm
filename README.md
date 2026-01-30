# Adept CRM - Gaming Sales Platform

A custom CRM built specifically for casino/gaming sales teams. Designed for Adept 4 Gaming's slot dispatch and gaming technology sales.

## Features

- **Account Management** - Track casinos with gaming-specific fields (CMS, Oasis status, slot counts)
- **Property Tracking** - Manage multiple properties per account with individual specs
- **Contact Management** - Track decision makers, slot directors, IT contacts
- **Deal Pipeline** - Visual Kanban board with drag-and-drop stage management
- **Activity Logging** - Track calls, emails, demos, conferences
- **Task Management** - Never miss a follow-up
- **Dashboard** - Pipeline overview, closing deals, overdue tasks

## Casino-Specific Fields

### Accounts
- Company Type (Tribal / Commercial / Cruise Line / Racetrack)
- Current CMS (Aristocrat Oasis, IGT Advantage, Konami Synkros, etc.)
- **Oasis Customer** - Key strategic field for Adept's wedge strategy
- Total Slot Machines across properties
- Gaming Jurisdiction
- Account Tier & Status

### Deals
- Products (SlotDispatch, GameFinder, ProgressiveLink, TicketManager)
- # Machines in scope
- Deal stages from Lead to Closed

## Quick Start (Development)

```bash
# Clone the repo
cd adept-crm

# Start backend
cd backend
npm install
npm run dev

# In another terminal, start frontend
cd frontend
npm install
npm run dev

# Open http://localhost:3000
```

Default login: `admin` / `admin123`

## Production Deployment

### Option 1: Docker (Recommended)

```bash
# Clone to your server
git clone <repo-url> adept-crm
cd adept-crm

# Configure environment
cp .env.example .env
# Edit .env and set JWT_SECRET to a random string!
nano .env

# Build and run
docker-compose up -d

# Check status
docker-compose ps
docker-compose logs -f
```

The app will be available at `http://your-server:3001`

### Option 2: Manual Deployment

```bash
# Install Node.js 20+
# Clone repo to server

# Build frontend
cd frontend
npm install
npm run build

# Setup backend
cd ../backend
npm install --production

# Create data directory
mkdir -p data

# Set environment variables
export NODE_ENV=production
export PORT=3001
export JWT_SECRET=your-secure-random-string
export DB_PATH=./data/crm.db

# Run with PM2 or systemd
npm start
```

### Reverse Proxy (Nginx)

```nginx
server {
    listen 80;
    server_name crm.yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Add SSL with Certbot:
```bash
sudo certbot --nginx -d crm.yourdomain.com
```

## API Endpoints

All endpoints require JWT authentication (except `/api/auth/login`).

### Auth
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register new user
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password

### Accounts
- `GET /api/accounts` - List accounts (with filters)
- `GET /api/accounts/:id` - Get account with related data
- `POST /api/accounts` - Create account
- `PUT /api/accounts/:id` - Update account
- `DELETE /api/accounts/:id` - Delete account

### Deals
- `GET /api/deals/pipeline/view` - Get pipeline Kanban data
- `PATCH /api/deals/:id/stage` - Update deal stage (for drag-drop)
- Standard CRUD endpoints

### Other Resources
- `/api/properties` - Property CRUD
- `/api/contacts` - Contact CRUD
- `/api/activities` - Activity CRUD
- `/api/tasks` - Task CRUD
- `/api/dashboard` - Dashboard aggregated data

## Database

Uses SQLite by default (perfect for single-server deployment). Database file is stored at `DB_PATH` (default: `./data/crm.db`).

### Backup

```bash
# Stop the app or use SQLite backup
sqlite3 /path/to/crm.db ".backup '/path/to/backup.db'"

# Or just copy the file (when app is stopped)
cp data/crm.db backups/crm-$(date +%Y%m%d).db
```

### Migration to PostgreSQL

The schema is designed to be portable. To switch to PostgreSQL:
1. Update `database.js` to use `pg` instead of `better-sqlite3`
2. Adjust SQL syntax for PostgreSQL (minimal changes needed)
3. Update connection string in environment

## Tech Stack

- **Backend**: Node.js, Express, better-sqlite3
- **Frontend**: React 18, React Router, Tailwind CSS
- **Drag & Drop**: @hello-pangea/dnd
- **Icons**: Lucide React
- **Build**: Vite

## Security Notes

1. **Change the default password** immediately after first login
2. **Set a strong JWT_SECRET** in production
3. Use HTTPS in production (via reverse proxy)
4. Consider adding rate limiting for production
5. Backup the database regularly

## Customization

### Adding New Fields

1. Add column to schema in `backend/database.js`
2. Update route handlers in `backend/routes/`
3. Update form components in `frontend/src/components/`
4. Update list/detail pages in `frontend/src/pages/`

### Changing Dropdown Options

Edit the constant arrays at the top of:
- `frontend/src/components/AccountForm.jsx`
- `frontend/src/components/DealForm.jsx`
- etc.

## Support

Built for Adept 4 Gaming by Claude. For issues or feature requests, contact your development team.

---

**Default Credentials**: admin / admin123  
**Change immediately in production!**
