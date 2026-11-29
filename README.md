# 🍃 WasteWise AI

> **Smart Food Waste Management & Rescue Platform powered by Google Gemini AI**

WasteWise AI is an intelligent, full-stack web application designed to combat food waste at home and in local communities. Leveraging Google's **Gemini AI multimodal vision model**, WasteWise AI helps users identify food items, monitor freshness, manage pantry inventory, donate surplus food through a community rescue network, and visualize environmental impact with real-time analytics.

---

## 🌟 Key Features

### 1. 🔍 AI-Powered Food Scanner
- **Multimodal Visual Analysis:** Upload or capture food images and analyze them instantly using the official `@google/genai` SDK and Gemini 2.5 Flash model.
- **Visual Freshness & Spoilage Indicators:** Identifies visible food conditions and flags potential spoilage risks without making unfounded safety guarantees.
- **Smart Recommendations:** Provides practical storage guidelines and creative waste-reduction suggestions (e.g., composting, recipe ideas).
- **Graceful Fallback:** Automatically switches to demo/offline mode if the backend server or API key is unavailable.

### 2. 📦 Real-Time Food Inventory
- **Pantry & Fridge Tracking:** Track stored food items, quantities, categories, purchase dates, and expiration dates.
- **Automated Freshness Badges:** Dynamic classification into **Fresh**, **Expiring Soon** (within 3 days), and **Expired**.
- **One-Click Rescue Listing:** Seamlessly transfer excess or expiring items directly to the Food Rescue community board.
- **Persistent Local Storage:** Retains inventory data locally (`wastewise_inventory`) with instant search and filtering.

### 3. 🤝 Food Rescue Management 2.0
- **Community Redistribution:** Share surplus food with local charities, neighbors, or community members.
- **Request Management:** Requesters can specify quantities and pickup notes while preventing over-requesting.
- **Provider Workflow & Tracking:** Providers can review incoming requests with a complete status workflow (**Pending** ➔ **Approved** / **Rejected** ➔ **Completed**).
- **Inventory Sync:** Quantities automatically update and completed items seamlessly reflect across the platform.

### 4. 📊 Food Waste Analytics & Environmental Impact
- **Live LocalStorage Statistics:** Real-time metrics calculated dynamically from actual pantry and rescue activities—no hardcoded sample data.
- **Visual Status Distribution:** Interactive SVG charts showing the proportion of fresh, expiring, expired, and rescued items.
- **Environmental Impact Calculator:** Transparent, clearly labelled estimates of:
  - **CO₂e Emissions Prevented** (~2.5 kg CO₂e per kg of food rescued)
  - **Water Conserved** (~1,000 L per kg of food rescued)
  - **Financial Savings in Malaysian Ringgit (RM)** based on estimated rescued food values.

---

## 🏗️ Architecture & Tech Stack

```
WasteWise-AI/
├── client/                 # React 19 + Vite Frontend
│   ├── src/
│   │   ├── assets/         # Images and SVG assets
│   │   ├── App.jsx         # Main navigation, state, and dashboard
│   │   ├── App.css         # Eco-friendly green-and-white theme
│   │   ├── FoodScanner.jsx # Multimodal AI camera & upload interface
│   │   ├── FoodInventory.jsx# Pantry & expiration tracker
│   │   ├── FoodRescue.jsx  # Community sharing & request tracking
│   │   ├── FoodAnalytics.jsx# Live charts & environmental metrics
│   │   └── mockFoodAnalysis.js # Demo fallback data
│   └── package.json
├── server/                 # Express.js Backend API
│   ├── index.js            # Express server & Gemini API integration
│   ├── .env.example        # Environment variables template
│   └── package.json
└── README.md
```

- **Frontend:**
  - [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
  - [Lucide React](https://lucide.dev/) (Modern iconography)
  - Vanilla CSS3 (Custom responsive layout with eco-friendly green palette)
- **Backend:**
  - [Node.js](https://nodejs.org/) & [Express 5](https://expressjs.com/)
  - Official [`@google/genai`](https://www.npmjs.com/package/@google/genai) SDK (Gemini 2.5 Flash / 3.5 Flash)
  - `dotenv` & `cors`
- **Data Persistence:** Browser `localStorage` (`wastewise_inventory`, `wastewise_rescue`, `wastewise_rescue_requests`)

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/)
- A **Google Gemini API Key** (Get one for free at [Google AI Studio](https://aistudio.google.com/))

---

### 1. Clone the Repository
```bash
git clone https://github.com/nuraliahatikah/WasteWise-AI-.git
cd WasteWise-AI-
```

---

### 2. Backend Setup
1. Navigate to the `server` directory and install dependencies:
   ```bash
   cd server
   npm install
   ```

2. Create a `.env` file from the provided `.env.example`:
   ```bash
   cp .env.example .env
   ```

3. Open `.env` and add your Gemini API key:
   ```env
   PORT=5000
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```

4. Start the backend server:
   ```bash
   npm run dev
   ```
   *The backend will run at `http://localhost:5000`.*

---

### 3. Frontend Setup
1. Open a new terminal, navigate to the `client` directory, and install dependencies:
   ```bash
   cd client
   npm install
   ```

2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The frontend will run at `http://localhost:5173`.*

---

## 📡 API Endpoints Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check endpoint returning backend status |
| `GET` | `/api/test-gemini` | Verifies connectivity to Google Gemini API models |
| `POST` | `/api/analyze-food` | Accepts base64 image data and returns structured JSON analysis from Gemini |

### Example Request (`POST /api/analyze-food`)
```json
{
  "image": "data:image/jpeg;base64,...",
  "prompt": "Identify this food item and check for spoilage."
}
```

---

## ☁️ Deploy to Google Cloud (Cloud Run)

WasteWise AI is pre-configured with a production multi-stage `Dockerfile` and `cloudbuild.yaml` ready for **Google Cloud Run** (Google Cloud's serverless container platform).

### Option A: 1-Click Continuous Deployment via Cloud Console (Recommended)
1. Go to the [Google Cloud Console](https://console.cloud.google.com/) and navigate to **Cloud Run**.
2. Click **Create Service**.
3. Select **"Continuously deploy from a repository"** and connect your GitHub account.
4. Select repository: `nuraliahatikah/WasteWise-AI-`, branch `main`, and build type **Dockerfile**.
5. Under **Authentication**, select **"Allow unauthenticated invocations"** (public web access).
6. Under **Environment variables**, add:
   - `GEMINI_API_KEY`: *(Your Google Gemini API Key)*
   - `NODE_ENV`: `production`
7. Click **Create**. Google Cloud Build will automatically build the container and provide your live HTTPS URL (e.g., `https://wastewise-ai-xxxx-as.a.run.app`).

### Option B: Deploy via Google Cloud Shell / `gcloud` CLI
Open [Google Cloud Shell](https://shell.cloud.google.com/) in your browser and run:
```bash
# 1. Clone the repository in Cloud Shell
git clone https://github.com/nuraliahatikah/WasteWise-AI-.git
cd WasteWise-AI-

# 2. Deploy directly to Cloud Run
gcloud run deploy wastewise-ai \
  --source . \
  --region asia-southeast1 \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY="your_api_key_here",NODE_ENV="production"
```

---

## 🔒 Security & Privacy
- **API Key Protection:** The `GEMINI_API_KEY` is strictly managed on the server side via environment variables and is never exposed to the client or committed to version control (`.gitignore` configured).
- **Responsible AI Disclaimer:** The AI Food Scanner provides observational analysis based on visual evidence. It does not replace certified laboratory testing or professional food safety guidelines.

---

## 📄 License
This project is licensed under the [ISC License](LICENSE).

---

## 🤝 Contributing
Contributions, suggestions, and feedback are welcome! Feel free to open an issue or submit a pull request.
