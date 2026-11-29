import { useState } from "react";
import {
  Upload,
  ScanLine,
  Image as ImageIcon,
  Leaf,
  AlertTriangle,
  CheckCircle,
  Sparkles,
  X,
  RefreshCw,
  Info,
  ShieldAlert,
  HelpCircle
} from "lucide-react";
import { mockFoodResults } from "./mockFoodAnalysis";

export default function FoodScanner() {
  const [image, setImage] = useState(null);
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [modelUsed, setModelUsed] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleImageUpload = (event) => {
    const selectedFile = event.target.files && event.target.files[0];
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      setErrorMessage("Please upload a valid image file (JPG, PNG, or WEBP).");
      return;
    }

    if (selectedFile.size > 7 * 1024 * 1024) {
      setErrorMessage("Image file is too large. Please select an image under 7MB.");
      return;
    }

    setErrorMessage("");
    setFile(selectedFile);
    setImage(URL.createObjectURL(selectedFile));
    setAnalysis(null);
    setModelUsed(null);
  };

  const analyseFood = async () => {
    if (!file) return;

    setLoading(true);
    setAnalysis(null);
    setErrorMessage("");
    setModelUsed(null);

    try {
      // Convert file to base64
      const reader = new FileReader();
      const base64Promise = new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result);
        reader.onerror = (err) => reject(err);
      });
      reader.readAsDataURL(file);

      const base64DataUrl = await base64Promise;

      // Post to backend API (supports localhost on any port, relative URL in production, or custom VITE_API_URL)
      const isLocal =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";

      const apiEndpoint =
        import.meta.env.VITE_API_URL ||
        (isLocal && window.location.port !== "5000"
          ? "http://localhost:5000/api/analyze-food"
          : "/api/analyze-food");

      const response = await fetch(apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          image: base64DataUrl,
          mimeType: file.type
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || `Server responded with status ${response.status}`
        );
      }

      setAnalysis(result.data);
      setModelUsed(result.modelUsed);
    } catch (err) {
      console.error("Food analysis failed:", err);
      setErrorMessage(
        err.message ||
          "Unable to connect to the backend server. Please make sure the server is running on port 5000."
      );
    } finally {
      setLoading(false);
    }
  };

  const runDemoFallback = () => {
    const filename = (file?.name || "").toLowerCase();
    let demoKey = "tomato";
    if (filename.includes("banana")) demoKey = "banana";
    else if (filename.includes("bread")) demoKey = "bread";
    const demo = mockFoodResults[demoKey] || mockFoodResults.tomato;
    setAnalysis(demo);
    setModelUsed("Demo Mode (Offline)");
    setErrorMessage("");
  };

  const resetScanner = () => {
    setImage(null);
    setFile(null);
    setAnalysis(null);
    setModelUsed(null);
    setLoading(false);
    setErrorMessage("");
  };

  return (
    <div className="scanner-page">
      <div className="scanner-header">
        <div>
          <p className="welcome">SMART FOOD TECHNOLOGY</p>
          <h1>AI Food Scanner</h1>
          <p className="scanner-subtitle">
            Upload food photos for Gemini AI vision recognition, shelf-life guidance,
            and waste reduction tips.
          </p>
        </div>
        <div className="scanner-badge">
          <Sparkles size={16} /> Gemini AI Vision
        </div>
      </div>

      <div className="scanner-layout">
        {/* Left Column: Image Upload & Controls */}
        <div className="panel scanner-upload-panel">
          <div className="panel-heading">
            <div>
              <h3>Upload Food Image</h3>
              <p>Select a clear photo of food to start AI analysis.</p>
            </div>
          </div>

          {!image ? (
            <label className="upload-area">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageUpload}
                hidden
              />
              <div className="upload-icon">
                <Upload size={28} />
              </div>
              <h3>Upload your food photo</h3>
              <p>Click to browse an image from your device</p>
              <span>Supported formats: JPG, PNG, WEBP (Max 7MB)</span>
            </label>
          ) : (
            <div className="preview-container">
              <img src={image} alt="Uploaded food" />
              <button
                className="remove-image"
                onClick={resetScanner}
                disabled={loading}
                aria-label="Remove image"
              >
                <X size={18} />
              </button>
              <p>
                <ImageIcon size={15} /> {file?.name} ({Math.round(file?.size / 1024)} KB)
              </p>
            </div>
          )}

          {errorMessage && (
            <div className="scanner-error-box">
              <ShieldAlert size={18} />
              <div style={{ flex: 1 }}>
                <strong>Analysis Failed:</strong>
                <p>{errorMessage}</p>
                <div style={{ marginTop: "10px" }}>
                  <button
                    type="button"
                    className="secondary-button"
                    style={{ fontSize: "13px", padding: "6px 12px" }}
                    onClick={runDemoFallback}
                  >
                    <Sparkles size={14} style={{ marginRight: "4px" }} /> Test with Demo Mode
                  </button>
                </div>
              </div>
            </div>
          )}

          <button
            className="primary-button scan-button"
            onClick={analyseFood}
            disabled={!image || loading}
          >
            {loading ? (
              <>
                <RefreshCw size={18} className="spin-icon" /> Analysing with Gemini...
              </>
            ) : (
              <>
                <ScanLine size={18} /> Analyse Food
              </>
            )}
          </button>

          {loading && (
            <div className="loading-message">
              <Sparkles size={17} />
              Examining food visual characteristics with Gemini AI...
            </div>
          )}
        </div>

        {/* Right Column: AI Analysis Results */}
        <div className="panel scanner-result-panel">
          <div className="panel-heading">
            <div>
              <h3>Analysis Results</h3>
              <p>
                {modelUsed
                  ? `Powered by Gemini AI (${modelUsed})`
                  : "Your food analysis will appear here."}
              </p>
            </div>
            <Sparkles color="#29954d" />
          </div>

          {!analysis ? (
            <div className="empty-result">
              <div className="empty-result-icon">
                <ScanLine size={34} />
              </div>
              <h3>Ready to analyse</h3>
              <p>
                Upload a food image and click <strong>Analyse Food</strong> to see
                identifications and storage recommendations.
              </p>
            </div>
          ) : (
            <div className="analysis-results">
              {/* If image was not recognized as food */}
              {!analysis.isFood ? (
                <div className="scanner-unidentified-box">
                  <div className="unidentified-header">
                    <HelpCircle size={22} />
                    <div>
                      <h3>Food Not Confirmed</h3>
                      <p>
                        {analysis.uncertaintyNotice ||
                          "Gemini AI could not identify a clear food item in this image."}
                      </p>
                    </div>
                  </div>
                  <div className="unidentified-details">
                    <p>
                      <strong>Observations:</strong> {analysis.condition}
                    </p>
                    <p>
                      <strong>Advice:</strong> {analysis.recommendation}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="result-success">
                    <CheckCircle size={18} />
                    Gemini AI Vision Analysis Completed
                  </div>

                  <div className="food-result-title">
                    <div className="food-symbol">
                      <Leaf size={23} />
                    </div>
                    <div>
                      <h2>{analysis.name}</h2>
                      <p>
                        {analysis.category}
                        {analysis.wasteRisk && ` · Waste Risk: ${analysis.wasteRisk}`}
                      </p>
                    </div>
                  </div>

                  <div className="result-grid">
                    <div className="result-metric">
                      <span>Visible Condition</span>
                      <strong>{analysis.condition}</strong>
                    </div>

                    <div className="result-metric">
                      <span>Observed Freshness</span>
                      <strong>{analysis.freshness}</strong>
                    </div>

                    <div className="result-metric">
                      <span>Storage Guidance</span>
                      <strong>{analysis.shelfLife}</strong>
                    </div>

                    <div className="result-metric">
                      <span>Spoilage Warning Signs</span>
                      <strong>{analysis.spoilageSigns || "None visually detected"}</strong>
                    </div>
                  </div>

                  {analysis.uncertaintyNotice && (
                    <div className="scanner-uncertainty-note">
                      <Info size={16} />
                      <p>
                        <strong>Visual Observation Note:</strong> {analysis.uncertaintyNotice}
                      </p>
                    </div>
                  )}

                  <div className="recommendation-box">
                    <div>
                      <Leaf size={19} />
                      <strong>Food Waste Prevention Ideas</strong>
                    </div>
                    <p>{analysis.recommendation}</p>
                  </div>

                  <div className="recommendation-box storage-box">
                    <div>
                      <Leaf size={19} />
                      <strong>Optimal Storage Tips</strong>
                    </div>
                    <p>{analysis.storageTip}</p>
                  </div>
                </>
              )}

              {/* Safety Disclaimer */}
              <div className="scanner-tip">
                <AlertTriangle size={19} />
                <p>
                  <strong>Food Safety Notice:</strong>{" "}
                  {analysis.warning ||
                    "Image analysis provides visual estimates only and cannot guarantee food safety or detect unseen pathogens. Always inspect texture and aroma before eating."}
                </p>
              </div>

              <button
                className="secondary-button reset-button"
                onClick={resetScanner}
              >
                Scan Another Food
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="scanner-tip bottom-tip">
        <Info size={18} />
        <p>
          <strong>Scientific Principle:</strong> WasteWise AI uses Google Gemini multimodal vision
          to evaluate exterior food attributes. It does not invent expiration dates or guarantee
          safety. Trust your senses and follow public health food storage rules.
        </p>
      </div>
    </div>
  );
}
