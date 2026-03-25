# ComandaFácil

A landing page app for ComandaFácil, a restaurant order management system. The app allows visitors to watch a promotional video and has an admin panel to upload/manage the video.

## Architecture

- **Frontend**: React + Vite (TypeScript, Tailwind CSS, shadcn/ui), runs on port 5000
- **Backend**: Express.js server (TypeScript via tsx), runs on port 3000
- **Database**: PostgreSQL (Replit-provisioned) via Drizzle ORM
- **File Storage**: Local filesystem (`public/uploads/` directory)

## Key Features

- Landing page showing a promotional video (fetched from DB setting)
- Hidden admin panel at `/admin` (password: "031") for uploading videos
- Video upload stored locally, URL persisted to `site_settings` table
- API proxied from Vite dev server (port 5000) to Express backend (port 3000)

## Project Structure

```
server/
  index.ts      - Express server with API routes and file upload
  db.ts         - Drizzle ORM database connection
  schema.ts     - Database schema (site_settings table)
src/
  pages/
    Index.tsx       - Landing page
    AdminPanel.tsx  - Admin video upload panel
    NotFound.tsx    - 404 page
  integrations/supabase/  - Legacy Supabase files (kept for reference, not used)
public/uploads/     - Uploaded video files
drizzle.config.ts   - Drizzle Kit configuration
vite.config.ts      - Vite config with API proxy to backend
```

## API Endpoints

- `GET /api/settings/:key` - Get a site setting by key
- `POST /api/upload-video` - Upload a video file (multipart/form-data, field: "video")
- `DELETE /api/video` - Remove the current video

## Development

```bash
npm run dev       # Starts both Express backend and Vite frontend
npm run build     # Build frontend for production
npm run db:push   # Push schema changes to database
```

## Deployment

Build: `npm run build`
Run: `node ./dist/index.cjs` (serves built frontend + API)

## Migration Notes

Originally built with Lovable using Supabase. Migrated to Replit with:
- Supabase replaced by Replit PostgreSQL + local file storage
- Express backend added for API and file upload handling
- Vite proxies API/upload requests to Express in development
