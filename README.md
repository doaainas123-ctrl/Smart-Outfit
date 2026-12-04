# Smart Outfit

Smart Outfit is a responsive web application designed to simplify digital
wardrobe management, personalised outfit coordination, virtual outfit
previews, and weekly outfit planning.

The system helps users make better use of their existing clothing items
by generating suitable outfit combinations based on personal preferences,
colour compatibility, undertone, style, mood, occasion, and season.

This project was developed as part of the TM471 Final Year Project at
the Arab Open University, Saudi Arabia (2026–2027).

## 1. Main Features

### Account Management
- User registration and login.
- Email verification.
- Password reset.
- Profile and personal preference management.

### Digital Wardrobe
- Add, edit, and delete clothing items.
- Categorise clothing items.
- Search and filter wardrobe items.
- Manage clothing availability.
- Upload clothing images.

### Outfit Generation
- Generate personalised outfit suggestions.
- Rule-based outfit recommendation algorithm.
- Colour harmony and undertone matching.
- Outfit suitability scoring.
- Variety and repetition control.
- Automatic selection of suitable outerwear and accessories.

### Manual Outfit Design
- Create outfits manually using existing wardrobe items.
- Save and edit customised outfit combinations.

### Virtual Mannequin
- Preview generated and saved outfits on a virtual mannequin.
- Support male and female mannequin forms.
- Automatically remove simple clothing image backgrounds.
- Position clothing images according to their categories.
- Combine shopping bag products with existing wardrobe items.

### Saved Outfits
- Save and organise outfit combinations.
- Mark outfits as favourites.
- Edit and delete saved outfits.
- Publish outfits to the community.

### Weekly Planner
- Assign saved outfits to specific dates.
- View upcoming outfit plans.
- Update and remove planned outfits.

### Community
- Publish and explore shared outfits.
- Like community posts.
- Follow other users.

### Shopping Bag
- Save products from external online stores.
- Preview products with existing wardrobe items.
- Visualise outfit combinations before purchasing.
- Access original product pages.

### Additional Features
- Arabic and English language support.
- Responsive interface for different screen sizes.
- Weather information.
- Fashion brand discovery.
- Browser extension for adding external products.

## 2. Technologies Used

| Technology | Purpose |
| --- | --- |
| React 18 | Frontend development and interactive UI components |
| Vite 5 | Development server and production build tool |
| JavaScript | Application logic and functionality |
| JSX | React component structure |
| HTML | Application structure |
| CSS | Styling and responsive design |
| Node.js | Backend runtime environment |
| Express 4 | REST API development |
| PostgreSQL | Relational database management |
| pg | PostgreSQL database connectivity |
| bcryptjs | Password hashing in database mode |
| JWT | Token-based authentication |
| Nodemailer | Email verification and password reset |
| dotenv | Environment variable management |
| CORS | Cross-origin communication |
| Canvas API | Browser-based image processing |
| Open-Meteo API | Weather information |

## 3. System Architecture

Smart Outfit follows a layered web architecture that separates
the user interface, application logic, backend services, and
persistent data storage.

### Frontend

The frontend is developed using React and Vite. It is responsible
for displaying the user interface, handling user interactions,
managing application state, generating outfit suggestions,
and processing clothing images.

### Backend

The backend is developed using Node.js and Express.
It provides REST APIs, handles authentication, manages database
operations, and supports email verification and product previews.

### Database

PostgreSQL is used to store structured application data,
including user accounts, wardrobe items, saved outfits,
planner entries, shopping bag items, and community interactions.

### Architecture Overview

```text
User
  |
Web Browser
  |
Frontend (React + Vite)
  |
Application State and Services
  |
  +-- Outfit Generation Engine
  |
  +-- Colour Matching Service
  |
  +-- Image Processing Service
  |
  +-- Local Storage
  |
  +-- REST API (Node.js + Express)
          |
          +-- PostgreSQL Database
          |
          +-- Email Service (Nodemailer)
```

The application supports both browser-based local storage
and database-backed storage.

When database mode is enabled, application state is synchronised
with the backend and PostgreSQL database.

## 4. Project Structure

```text
Smart-Outfit/
|
|-- index.html
|-- package.json
|-- vite.config.js
|-- README.md
|
|-- docs/
|   |-- ARCHITECTURE.md
|   |-- SOURCE-CONTROL.md
|
|-- extension/
|-- public/
|
|-- server/
|   |-- index.js
|   |-- db.js
|   |-- schema.sql
|   |-- init-db.js
|   |-- emailCodes.js
|   |-- productPreview.js
|   |-- package.json
|   |-- .env.example
|
|-- src/
    |
    |-- main.jsx
    |-- App.jsx
    |
    |-- components/
    |-- screens/
    |-- hooks/
    |-- models/
    |-- services/
    |-- data/
    |-- i18n/
    |-- styles/
```

### Main Directories

| Directory | Description |
| --- | --- |
| components | Reusable user interface components |
| screens | Main application pages |
| hooks | Application state and custom React hooks |
| models | Data model definitions and factory functions |
| services | Business logic, algorithms and data access |
| data | Reference and sample data |
| i18n | Arabic and English translations |
| styles | Application styling and theme |
| server | Backend services and database implementation |
| extension | Browser extension functionality |
| docs | Additional project documentation |

### Main Source Files

| File | Responsibility |
| --- | --- |
| main.jsx | React application entry point |
| App.jsx | Application navigation and screen management |
| useAppData.js | Application state and user actions |
| outfitGenerator.js | Outfit generation and scoring |
| colourMatchingService.js | Colour harmony and undertone evaluation |
| wardrobeRepository.js | Wardrobe and application data operations |
| storageService.js | Local storage and database synchronisation |
| authService.js | Registration, login and authentication |
| imageService.js | Clothing image processing |
| api.js | Communication with backend APIs |
| Mannequin.jsx | Virtual mannequin visualisation |
| BagTryOn.jsx | Shopping bag outfit previews |
| OutfitComposer.jsx | Manual outfit creation |
| schema.sql | Database schema and relationships |

## 5. Database Design

PostgreSQL was selected because Smart Outfit requires structured
data storage and relationships between multiple entities.

PostgreSQL provides relational constraints, transaction support,
arrays, JSON and JSONB data types, which are useful for managing
both structured records and flexible outfit-related information.

### Database Tables

| Table | Description |
| --- | --- |
| users | User accounts and preferences |
| clothing_items | User wardrobe items |
| outfits | Saved outfit combinations |
| outfit_items | Relationship between outfits and clothing items |
| planner_entries | Scheduled outfits |
| bag_items | Saved shopping products |
| community_posts | Published outfits |
| post_likes | Community post likes |
| follows | User following relationships |

The database uses primary keys, foreign keys, and relational
constraints to maintain data consistency.

The outfit_items table supports the many-to-many relationship
between outfits and clothing items.

Database transactions are used during application state
synchronisation.

## 6. Outfit Generation Algorithm

Smart Outfit uses a rule-based recommendation algorithm
rather than artificial intelligence or machine learning.

The algorithm evaluates possible outfit combinations using
predefined rules and weighted scoring factors.

The main implementation is located in:

- src/services/outfitGenerator.js
- src/services/colourMatchingService.js

### Generation Process

1. Receive the user's selected preferences.
2. Retrieve available wardrobe items.
3. Filter clothing items based on the selected criteria.
4. Check whether the required clothing items are available.
5. Create valid outfit combinations.
6. Evaluate colour compatibility, style, mood, and season.
7. Calculate outfit suitability scores.
8. Apply variety and repetition control.
9. Add suitable outerwear or accessories when required.
10. Rank and display suitable outfit suggestions.

### Outfit Scoring Factors

| Factor | Weight |
| --- | --- |
| Colour Compatibility | 40% |
| Style Fit | 30% |
| Mood Fit | 15% |
| Season Fit | 15% |
| Total | 100% |

The weighted outfit score is calculated as follows:

```javascript
score = Math.round(
  colourFit.score * 0.4 +
  styleFit * 0.3 +
  moodFit * 0.15 +
  seasonFit * 0.15
);
```

### Colour Compatibility

Colour compatibility consists of two main factors:

| Factor | Weight |
| --- | --- |
| Colour Harmony | 60% |
| Undertone Fit | 40% |

```javascript
colourScore = Math.round(
  harmony * 0.6 +
  undertoneFit.score * 0.4
);
```

Colour matching is automatically evaluated during outfit
generation rather than being a separate user operation.

The algorithm also applies variety rules to reduce repetitive
outfit suggestions.

These percentages represent algorithm scoring weights,
not measured recommendation accuracy.

## 7. Virtual Mannequin and Image Processing

The virtual mannequin allows users to visualise outfit
combinations before wearing or purchasing clothing items.

The feature supports generated outfits, saved outfits,
and combinations containing shopping bag products.

### Image Processing

The application uses the browser Canvas API to process
clothing images.

The image processing service performs operations such as:

- Image resizing.
- Dominant colour estimation.
- Background removal.
- Transparency processing.

Background removal uses a flood-fill algorithm that starts
from the image corners and identifies connected pixels with
similar colours.

Matching background pixels are made transparent, allowing
clothing images to be displayed over the mannequin.

### Mannequin Visualisation

Clothing images are positioned in predefined body zones
according to their categories.

The virtual mannequin provides a two-dimensional visual preview.
It does not simulate exact body measurements, physical garment
fit, or realistic fabric movement.

No external artificial intelligence service is required
for the mannequin image processing.

## 8. Authentication and Security

The system supports user registration, login, email verification,
and password reset.

In database mode, user passwords are hashed using bcryptjs
before being stored in PostgreSQL.

JSON Web Tokens (JWT) are used to authenticate protected
backend requests.

Nodemailer is used to send six-digit email verification
and password reset codes.

Verification codes expire after 15 minutes and are subject
to an attempt limit.

The browser-based authentication mode is intended for
local demonstration and development purposes.

Further security improvements are required before
production deployment.

## 9. REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/health | Check database connectivity |
| POST | /api/auth/signup | Register a new user |
| POST | /api/auth/signin | Authenticate a user |
| POST | /api/auth/send-code | Send an email verification or reset code |
| POST | /api/auth/check-code | Validate a verification code |
| POST | /api/auth/reset | Reset a password |
| GET | /api/state | Retrieve application state |
| PUT | /api/state | Update application state |
| POST | /api/product | Retrieve product preview information |

## 10. Installation and Setup

### Prerequisites

The following software is required:

- Node.js
- npm
- PostgreSQL (for database mode)
- A modern web browser
- SMTP credentials (optional, for real email delivery)

### Step 1: Install Frontend Dependencies

Open a terminal in the Smart-Outfit project directory.

```bash
npm install
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Configure Backend Environment Variables

Create a PostgreSQL database named smart_outfit, or use
another database name and update the connection URL.

Create a .env file inside the server directory using
server/.env.example as a template.

```dotenv
DATABASE_URL=postgresql://YOUR_DB_USER:YOUR_DB_PASSWORD@localhost:5432/smart_outfit
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
PORT=4000

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
MAIL_FROM=
```

Replace the placeholder values with your own configuration.

SMTP configuration is optional during development.
If SMTP is not configured, email verification and password
reset codes are displayed in the backend terminal.

Do not commit actual passwords, authentication secrets,
or SMTP credentials to source control.

### Step 4: Initialise the Database

From the server directory:

```bash
npm run db:init
```

This command creates the required database tables and
initialises demonstration community data.

### Step 5: Enable Database Mode

Create a separate .env file in the root project directory.

```dotenv
VITE_USE_DB=true
```

Restart Vite after changing environment variables.

### Step 6: Run the Backend

From the server directory:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:4000
```

### Step 7: Run the Frontend

Open a second terminal in the root project directory.

```bash
npm run dev
```

Open the URL displayed by Vite in your browser,
normally:

```text
http://localhost:5173
```

Keep both terminals running while using the application.

### Local Storage Mode

To run the application using browser-based local storage,
set the following value in the root .env file:

```dotenv
VITE_USE_DB=false
```

The backend is still required for email-code delivery
and product preview requests.

### Production Build

To generate the frontend production build:

```bash
npm run build
```

The generated frontend files are stored in the dist directory.

Online deployment requires additional backend, database,
API, and security configuration.

## 11. System Testing

The system was evaluated using functional testing,
black-box testing, and user acceptance testing.

The main testing areas included:

- Registration and login.
- Wardrobe management.
- Outfit generation.
- Weekly planner.
- Community functionality.
- Shopping bag management.
- Navigation and usability.

According to the documented project testing results:

| Testing Type | Result |
| --- | --- |
| Functional Testing | 7 out of 7 test cases passed |
| User Acceptance Testing | 5 out of 5 criteria accepted |

These results represent the documented test cases and
evaluation criteria, rather than complete system-wide
test coverage.

## 12. Limitations

- Outfit recommendations depend on available wardrobe items.
- Recommendations are based on predefined rules.
- Background removal works best with simple backgrounds.
- The virtual mannequin does not simulate exact garment fitting.
- External product previews depend on product page availability.
- The system does not provide in-app purchasing.
- Further security improvements are required for production use.

## 13. Future Improvements

- Integrate artificial intelligence for adaptive recommendations.
- Improve clothing image recognition and background removal.
- Expand available accessory categories.
- Deploy the application online.
- Improve mannequin visualisation.
- Provide access to professional fashion stylists.

## 14. Project Information

- Project Name: Smart Outfit
- Course: TM471 - Final Year Project
- University: Arab Open University - Saudi Arabia
- Faculty: Faculty of Computer Studies
- Academic Year: 2026-2027

---

Smart Outfit

Your Wardrobe. Smarter Choices.