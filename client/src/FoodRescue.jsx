import { useEffect, useMemo, useState } from "react";
import {
  Heart,
  Package,
  Clock,
  CheckCircle,
  Trash2,
  Leaf,
  AlertTriangle,
  Send,
  User,
  MessageSquare,
  ShieldCheck,
  Check,
  X,
  Info,
  Layers
} from "lucide-react";

import "./App.css";

const INVENTORY_KEY = "wastewise_inventory";
const RESCUE_KEY = "wastewise_rescue";
const REQUESTS_KEY = "wastewise_rescue_requests";

function getDaysRemaining(expiry) {
  if (!expiry) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiryDate = new Date(`${expiry}T00:00:00`);
  if (isNaN(expiryDate.getTime())) return 0;

  const difference = expiryDate.getTime() - today.getTime();
  return Math.ceil(difference / (1000 * 60 * 60 * 24));
}

export default function FoodRescue() {
  const [inventory, setInventory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(INVENTORY_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [listings, setListings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RESCUE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [requests, setRequests] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(REQUESTS_KEY)) || [];
    } catch {
      return [];
    }
  });

  // Active Role/Perspective View: "provider" (Manage Food & Incoming Requests) or "requester" (Browse & Request Food)
  const [activeRole, setActiveRole] = useState("all"); // "all", "provider", "requester"

  // Modal / Form state for submitting a rescue request
  const [requestModalItem, setRequestModalItem] = useState(null);
  const [requesterName, setRequesterName] = useState("");
  const [requestedQuantity, setRequestedQuantity] = useState("1");
  const [requesterMessage, setRequesterMessage] = useState("");
  const [requestError, setRequestError] = useState("");
  const [successNotice, setSuccessNotice] = useState("");

  // Storage synchronization
  useEffect(() => {
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
    window.dispatchEvent(new Event("wastewise_data_updated"));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem(RESCUE_KEY, JSON.stringify(listings));
    window.dispatchEvent(new Event("wastewise_data_updated"));
  }, [listings]);

  useEffect(() => {
    localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
    window.dispatchEvent(new Event("wastewise_data_updated"));
  }, [requests]);

  // Sync if storage changes in another tab
  useEffect(() => {
    const handleStorage = (e) => {
      if (!e || e.key === INVENTORY_KEY || e.key === RESCUE_KEY || e.key === REQUESTS_KEY || e.key === null) {
        try {
          const inv = localStorage.getItem(INVENTORY_KEY);
          if (inv) setInventory(JSON.parse(inv));
        } catch { /* ignore */ }
        try {
          const list = localStorage.getItem(RESCUE_KEY);
          if (list) setListings(JSON.parse(list));
        } catch { /* ignore */ }
        try {
          const reqs = localStorage.getItem(REQUESTS_KEY);
          if (reqs) setRequests(JSON.parse(reqs));
        } catch { /* ignore */ }
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Items in inventory expiring within 3 days that are not yet listed as Available
  const eligibleItems = useMemo(() => {
    return inventory.filter((item) => {
      const days = getDaysRemaining(item.expiry);
      const alreadyListed = listings.some(
        (listing) =>
          listing.inventoryId === item.id &&
          listing.status === "Available"
      );
      return days >= 0 && days <= 3 && !alreadyListed;
    });
  }, [inventory, listings]);

  // Available food listings with available quantity > 0
  const availableListings = useMemo(() => {
    return listings.filter((item) => item.status === "Available" && Number(item.quantity) > 0);
  }, [listings]);

  // Rescue Counts
  const availableCount = listings.filter((item) => item.status === "Available").length;
  const rescuedCount = listings.filter((item) => item.status === "Rescued").length;

  const pendingRequestsCount = requests.filter((r) => r.status === "Pending").length;

  // Notification auto-clear
  useEffect(() => {
    if (successNotice) {
      const timer = setTimeout(() => setSuccessNotice(""), 4000);
      return () => clearTimeout(timer);
    }
  }, [successNotice]);

  // Action: Create Listing from inventory item
  const createListing = (item) => {
    const newListing = {
      id: Date.now(),
      inventoryId: item.id,
      name: item.name,
      category: item.category,
      quantity: Number(item.quantity),
      initialQuantity: Number(item.quantity),
      unit: item.unit,
      expiry: item.expiry,
      status: "Available",
      createdAt: new Date().toISOString()
    };

    setListings((previous) => [newListing, ...previous]);
    setSuccessNotice(`Rescue listing created for "${item.name}"!`);
  };

  // Action: Delete Listing
  const deleteListing = (listingId) => {
    const hasActiveRequests = requests.some(
      (r) => r.listingId === listingId && (r.status === "Pending" || r.status === "Approved")
    );

    if (hasActiveRequests) {
      alert("Cannot remove listing with pending or approved requests. Please reject or complete them first.");
      return;
    }

    setListings((previous) => previous.filter((item) => item.id !== listingId));
    setRequests((previous) => previous.filter((r) => r.listingId !== listingId));
  };

  // Open Request Modal
  const openRequestModal = (listing) => {
    setRequestModalItem(listing);
    setRequesterName("");
    setRequestedQuantity("1");
    setRequesterMessage("");
    setRequestError("");
  };

  // Close Request Modal
  const closeRequestModal = () => {
    setRequestModalItem(null);
    setRequestError("");
  };

  // Submit Rescue Request
  const handleSubmitRequest = (e) => {
    e.preventDefault();
    if (!requestModalItem) return;

    const trimmedName = requesterName.trim();
    if (!trimmedName) {
      setRequestError("Please enter your name or organization.");
      return;
    }

    const qty = Number(requestedQuantity);
    if (!qty || qty <= 0) {
      setRequestError("Quantity must be at least 1.");
      return;
    }

    if (qty > requestModalItem.quantity) {
      setRequestError(
        `Requested quantity cannot exceed available amount (${requestModalItem.quantity} ${requestModalItem.unit}).`
      );
      return;
    }

    // Check for duplicate pending request by same requester for same listing
    const duplicate = requests.some(
      (r) =>
        r.listingId === requestModalItem.id &&
        r.status === "Pending" &&
        r.requesterName.trim().toLowerCase() === trimmedName.toLowerCase()
    );

    if (duplicate) {
      setRequestError("You already have an active pending request for this food item.");
      return;
    }

    const newRequest = {
      id: Date.now(),
      listingId: requestModalItem.id,
      foodName: requestModalItem.name,
      category: requestModalItem.category,
      unit: requestModalItem.unit,
      requestedQuantity: qty,
      requesterName: trimmedName,
      message: requesterMessage.trim(),
      status: "Pending", // Pending -> Approved -> Completed (or Rejected)
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [
        {
          action: "Submitted",
          timestamp: new Date().toISOString(),
          note: `Requested ${qty} ${requestModalItem.unit} by ${trimmedName}`
        }
      ]
    };

    setRequests((previous) => [newRequest, ...previous]);
    closeRequestModal();
    setSuccessNotice(`Request submitted successfully for ${qty} ${requestModalItem.unit} of ${requestModalItem.name}!`);
  };

  // Provider Action: Approve Request
  const handleApproveRequest = (requestId) => {
    const request = requests.find((r) => r.id === requestId);
    if (!request || request.status !== "Pending") return;

    const listing = listings.find((l) => l.id === request.listingId);
    if (!listing || listing.status !== "Available") {
      alert("This food listing is no longer available.");
      return;
    }

    if (request.requestedQuantity > listing.quantity) {
      alert(`Cannot approve: requested quantity (${request.requestedQuantity}) exceeds remaining listing quantity (${listing.quantity}).`);
      return;
    }

    const now = new Date().toISOString();

    setRequests((previous) =>
      previous.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: "Approved",
              updatedAt: now,
              history: [
                ...r.history,
                {
                  action: "Approved",
                  timestamp: now,
                  note: "Provider approved request. Awaiting pickup/collection."
                }
              ]
            }
          : r
      )
    );

    setSuccessNotice(`Request approved for ${request.requesterName}. Ready for collection!`);
  };

  // Provider Action: Reject Request
  const handleRejectRequest = (requestId) => {
    const request = requests.find((r) => r.id === requestId);
    if (!request || (request.status !== "Pending" && request.status !== "Approved")) return;

    const reason = prompt("Optional reason for rejection (or leave blank):", "") || "";
    const now = new Date().toISOString();

    setRequests((previous) =>
      previous.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: "Rejected",
              rejectionReason: reason.trim(),
              updatedAt: now,
              history: [
                ...r.history,
                {
                  action: "Rejected",
                  timestamp: now,
                  note: reason.trim() ? `Reason: ${reason.trim()}` : "Provider declined request."
                }
              ]
            }
          : r
      )
    );

    setSuccessNotice(`Request marked as rejected.`);
  };

  // Provider Action: Mark Request as Completed (Collected)
  // This updates remaining listing quantity and, if fully collected, removes or decrements inventory
  const handleCompleteRequest = (requestId) => {
    const request = requests.find((r) => r.id === requestId);
    if (!request || request.status !== "Approved") return;

    const listing = listings.find((l) => l.id === request.listingId);
    if (!listing) return;

    const now = new Date().toISOString();
    const qtyDeducted = request.requestedQuantity;
    const remainingListingQty = Math.max(0, listing.quantity - qtyDeducted);

    // 1. Update Request status to Completed
    setRequests((previous) =>
      previous.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: "Completed",
              updatedAt: now,
              history: [
                ...r.history,
                {
                  action: "Completed",
                  timestamp: now,
                  note: `Food collected by ${request.requesterName}. Rescue complete!`
                }
              ]
            }
          : r
      )
    );

    // 2. Update Listing remaining quantity. If 0, mark listing status as "Rescued"
    setListings((previous) =>
      previous.map((l) => {
        if (l.id === listing.id) {
          return {
            ...l,
            quantity: remainingListingQty,
            status: remainingListingQty <= 0 ? "Rescued" : "Available",
            rescuedAt: remainingListingQty <= 0 ? now : l.rescuedAt
          };
        }
        return l;
      })
    );

    // 3. Update Inventory: decrement quantity or remove item once rescue collection is completed
    setInventory((previous) => {
      const targetItem = previous.find((i) => i.id === listing.inventoryId);
      if (!targetItem) return previous;

      const newInvQty = targetItem.quantity - qtyDeducted;
      if (newInvQty <= 0) {
        return previous.filter((i) => i.id !== listing.inventoryId);
      } else {
        return previous.map((i) =>
          i.id === listing.inventoryId ? { ...i, quantity: newInvQty } : i
        );
      }
    });

    setSuccessNotice(`Rescue completed! ${qtyDeducted} ${request.unit} of "${request.foodName}" marked as rescued.`);
  };

  // Legacy direct "Mark as Rescued" for listings without requests (e.g. self-distributed or direct donation)
  const markAsRescuedDirectly = (listingId) => {
    const listing = listings.find((item) => item.id === listingId);
    if (!listing) return;

    setListings((previous) =>
      previous.map((item) =>
        item.id === listingId ? { ...item, status: "Rescued" } : item
      )
    );

    // Remove from inventory
    setInventory((previous) =>
      previous.filter((item) => item.id !== listing.inventoryId)
    );

    // Also mark any pending/approved requests for this listing as completed or closed
    setRequests((previous) =>
      previous.map((r) =>
        r.listingId === listingId && r.status !== "Completed" && r.status !== "Rejected"
          ? {
              ...r,
              status: "Completed",
              updatedAt: new Date().toISOString(),
              history: [
                ...r.history,
                {
                  action: "Direct Rescue",
                  timestamp: new Date().toISOString(),
                  note: "Listing marked directly as rescued by provider."
                }
              ]
            }
          : r
      )
    );

    setSuccessNotice(`"${listing.name}" marked as rescued directly.`);
  };

  return (
    <div className="rescue-page">
      {/* Header */}
      <div className="rescue-header">
        <div>
          <div className="rescue-badge-row">
            <span className="welcome">FOOD REDISTRIBUTION NETWORK</span>
            <span className="rescue-version-tag">Rescue Management 2.0</span>
          </div>
          <h1>Food Rescue</h1>
          <p>
            Connect surplus food with community members. Manage rescue requests,
            track pickups, and reduce food waste collaboratively.
          </p>
        </div>

        <div className="rescue-header-icon">
          <Heart size={30} />
        </div>
      </div>

      {/* Simulated Mode Banner */}
      <div className="rescue-demo-banner">
        <Info size={18} />
        <div>
          <strong>Local Prototype Notice:</strong> Actions in this dashboard run locally in your browser
          via Local Storage. Both food provider management and recipient request actions are demonstrated
          within this interface to simulate the complete food rescue lifecycle.
        </div>
      </div>

      {/* Success Notification Alert */}
      {successNotice && (
        <div className="rescue-alert-success">
          <CheckCircle size={18} />
          <span>{successNotice}</span>
        </div>
      )}

      {/* Top Stats Overview */}
      <div className="rescue-stats">
        <div className="rescue-stat-card">
          <Package size={23} />
          <div>
            <h2>{eligibleItems.length}</h2>
            <p>Eligible In Inventory</p>
          </div>
        </div>

        <div className="rescue-stat-card">
          <Clock size={23} />
          <div>
            <h2>{availableCount}</h2>
            <p>Active Listings</p>
          </div>
        </div>

        <div className="rescue-stat-card">
          <Send size={23} />
          <div>
            <h2>{pendingRequestsCount}</h2>
            <p>Pending Requests</p>
          </div>
        </div>

        <div className="rescue-stat-card">
          <CheckCircle size={23} />
          <div>
            <h2>{rescuedCount}</h2>
            <p>Food Rescued</p>
          </div>
        </div>
      </div>

      {/* Perspective Filter Bar */}
      <div className="rescue-filter-tabs">
        <button
          className={`filter-tab ${activeRole === "all" ? "active" : ""}`}
          onClick={() => setActiveRole("all")}
        >
          <Layers size={16} /> All Activities
        </button>
        <button
          className={`filter-tab ${activeRole === "provider" ? "active" : ""}`}
          onClick={() => setActiveRole("provider")}
        >
          <Package size={16} /> Provider Hub (Listings & Incoming)
        </button>
        <button
          className={`filter-tab ${activeRole === "requester" ? "active" : ""}`}
          onClick={() => setActiveRole("requester")}
        >
          <Heart size={16} /> Requester Hub (Browse & My Requests)
        </button>
      </div>

      {/* SECTION 1: INVENTORY ITEMS EXPIRING (Needs Rescue) */}
      {(activeRole === "all" || activeRole === "provider") && (
        <section className="rescue-section">
          <div className="rescue-section-heading">
            <div>
              <h2>Food That Needs Rescue</h2>
              <p>Inventory items expiring within 3 days ready to be listed for rescue.</p>
            </div>
            <AlertTriangle size={22} color="#d97706" />
          </div>

          {eligibleItems.length === 0 ? (
            <div className="rescue-empty">
              <Leaf size={35} />
              <h3>No eligible food right now</h3>
              <p>
                Food approaching its expiry date in your inventory will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="rescue-food-grid">
              {eligibleItems.map((item) => {
                const days = getDaysRemaining(item.expiry);

                return (
                  <div className="rescue-food-card" key={item.id}>
                    <div className="rescue-food-icon">
                      <Leaf size={25} />
                    </div>

                    <h3>{item.name}</h3>
                    <p className="rescue-food-cat">{item.category}</p>

                    <div className="rescue-food-details">
                      <span>Quantity: <strong>{item.quantity} {item.unit}</strong></span>
                      <span>Expiry: {item.expiry}</span>
                    </div>

                    <div className="rescue-expiry">
                      {days === 0 ? "Expires today" : `${days} day(s) remaining`}
                    </div>

                    <button
                      className="rescue-primary-btn"
                      onClick={() => createListing(item)}
                    >
                      <Heart size={16} />
                      Publish Rescue Listing
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: AVAILABLE LISTINGS (Requester Can Request) */}
      {(activeRole === "all" || activeRole === "requester") && (
        <section className="rescue-section">
          <div className="rescue-section-heading">
            <div>
              <h2>Available Food for Rescue</h2>
              <p>Browse active food listings and submit a rescue request.</p>
            </div>
            <Package size={22} color="#258b46" />
          </div>

          {availableListings.length === 0 ? (
            <div className="rescue-empty">
              <Package size={35} />
              <h3>No food currently available for rescue</h3>
              <p>Check back soon or create listings from eligible inventory items above.</p>
            </div>
          ) : (
            <div className="rescue-food-grid">
              {availableListings.map((listing) => {
                const days = getDaysRemaining(listing.expiry);
                const hasPendingReq = requests.some(
                  (r) => r.listingId === listing.id && r.status === "Pending"
                );

                return (
                  <div className="rescue-food-card available-card" key={listing.id}>
                    <div className="rescue-card-top">
                      <span className="card-badge available">Available</span>
                      <small className="card-exp">
                        {days <= 0 ? "Expires today" : `${days}d left`}
                      </small>
                    </div>

                    <h3>{listing.name}</h3>
                    <p className="rescue-food-cat">{listing.category}</p>

                    <div className="rescue-stock-box">
                      <span className="stock-label">Available Quantity:</span>
                      <strong className="stock-qty">{listing.quantity} {listing.unit}</strong>
                    </div>

                    <div className="rescue-card-actions">
                      <button
                        className="rescue-request-btn"
                        onClick={() => openRequestModal(listing)}
                      >
                        <Send size={15} /> Request Food
                      </button>

                      {/* Provider quick action */}
                      <button
                        className="rescue-quick-btn"
                        title="Direct complete without request"
                        onClick={() => markAsRescuedDirectly(listing.id)}
                      >
                        Direct Rescue
                      </button>
                    </div>

                    {hasPendingReq && (
                      <div className="card-pending-notice">
                        <Clock size={13} /> Active requests in review
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 3: RESCUE REQUEST MANAGEMENT & TRACKING */}
      <section className="rescue-section">
        <div className="rescue-section-heading">
          <div>
            <h2>Rescue Requests & Tracking</h2>
            <p>
              Manage incoming requests, approve pickups, and track status transitions.
            </p>
          </div>
          <Clock size={22} color="#218c45" />
        </div>

        {requests.length === 0 ? (
          <div className="rescue-empty">
            <Send size={35} />
            <h3>No rescue requests submitted yet</h3>
            <p>When you or community members request an available food item, it will appear here.</p>
          </div>
        ) : (
          <div className="requests-table-container">
            <div className="requests-list">
              {requests.map((request) => {
                const listing = listings.find((l) => l.id === request.listingId);
                const remainingInListing = listing ? listing.quantity : 0;

                return (
                  <div className={`request-card status-${request.status.toLowerCase()}`} key={request.id}>
                    <div className="request-card-header">
                      <div className="request-main-info">
                        <div className="request-requester">
                          <User size={18} />
                          <strong>{request.requesterName}</strong>
                        </div>
                        <span className="request-date">
                          {new Date(request.createdAt).toLocaleDateString()} {new Date(request.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className="request-status-pill-wrap">
                        <span className={`request-status-pill ${request.status.toLowerCase()}`}>
                          {request.status}
                        </span>
                      </div>
                    </div>

                    <div className="request-body">
                      <div className="request-item-summary">
                        <h4>{request.foodName}</h4>
                        <p>{request.category}</p>
                        <div className="request-amount">
                          Requested: <strong>{request.requestedQuantity} {request.unit}</strong>
                          {request.status === "Pending" && (
                            <span className="stock-hint">
                              (Listing has {remainingInListing} {request.unit} left)
                            </span>
                          )}
                        </div>
                      </div>

                      {request.message && (
                        <div className="request-message-box">
                          <MessageSquare size={14} />
                          <span>&ldquo;{request.message}&rdquo;</span>
                        </div>
                      )}

                      {request.rejectionReason && (
                        <div className="request-rejection-note">
                          <AlertTriangle size={14} />
                          <span>Rejection note: {request.rejectionReason}</span>
                        </div>
                      )}
                    </div>

                    {/* Status Timeline */}
                    <div className="request-timeline">
                      <div className="timeline-title">Status Timeline:</div>
                      <div className="timeline-steps">
                        {request.history && request.history.map((step, idx) => (
                          <div className="timeline-step" key={idx}>
                            <div className="timeline-dot" />
                            <div className="timeline-content">
                              <strong>{step.action}</strong>
                              <small>{new Date(step.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
                              <p>{step.note}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actions for Provider */}
                    <div className="request-actions-bar">
                      {request.status === "Pending" && (
                        <>
                          <button
                            className="btn-action approve"
                            onClick={() => handleApproveRequest(request.id)}
                          >
                            <Check size={16} /> Approve Request
                          </button>
                          <button
                            className="btn-action reject"
                            onClick={() => handleRejectRequest(request.id)}
                          >
                            <X size={16} /> Reject Request
                          </button>
                        </>
                      )}

                      {request.status === "Approved" && (
                        <>
                          <button
                            className="btn-action complete"
                            onClick={() => handleCompleteRequest(request.id)}
                          >
                            <CheckCircle size={16} /> Mark as Collected & Completed
                          </button>
                          <button
                            className="btn-action reject-secondary"
                            onClick={() => handleRejectRequest(request.id)}
                          >
                            Cancel / Decline
                          </button>
                        </>
                      )}

                      {request.status === "Completed" && (
                        <div className="completed-confirmation">
                          <ShieldCheck size={17} /> Food collected & rescued successfully!
                        </div>
                      )}

                      {request.status === "Rejected" && (
                        <span className="rejected-label">Request closed.</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 4: ALL RESCUE LISTINGS & ARCHIVE */}
      <section className="rescue-section">
        <div className="rescue-section-heading">
          <div>
            <h2>All Rescue Listings</h2>
            <p>Overview of all published listings and rescued outcomes.</p>
          </div>
        </div>

        {listings.length === 0 ? (
          <div className="rescue-empty">
            <Package size={35} />
            <h3>No rescue listings yet</h3>
            <p>Publish a listing from your eligible inventory items above.</p>
          </div>
        ) : (
          <div className="rescue-list">
            {listings.map((item) => (
              <div className="rescue-list-item" key={item.id}>
                <div className="rescue-list-info">
                  <h3>{item.name}</h3>
                  <p>
                    {item.quantity} {item.unit} remaining · {item.category}
                  </p>
                  <small>Expiry: {item.expiry}</small>
                </div>

                <div className="rescue-list-actions">
                  <span
                    className={
                      item.status === "Rescued"
                        ? "rescue-status rescued"
                        : "rescue-status available"
                    }
                  >
                    {item.status === "Rescued" ? "Completed / Rescued" : "Active Available"}
                  </span>

                  {item.status === "Available" && (
                    <button
                      className="rescue-complete-btn"
                      onClick={() => markAsRescuedDirectly(item.id)}
                    >
                      Direct Rescued
                    </button>
                  )}

                  <button
                    className="rescue-delete-btn"
                    onClick={() => deleteListing(item.id)}
                    aria-label={`Delete ${item.name} listing`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal Dialog for Submitting a Rescue Request */}
      {requestModalItem && (
        <div className="rescue-modal-backdrop" onClick={closeRequestModal}>
          <div className="rescue-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="rescue-modal-header">
              <div>
                <h3>Request Food Rescue</h3>
                <p>Reserve available surplus food for pickup.</p>
              </div>
              <button
                className="modal-close-btn"
                onClick={closeRequestModal}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-food-summary">
              <div className="food-symbol">
                <Leaf size={22} />
              </div>
              <div>
                <strong>{requestModalItem.name}</strong>
                <small>
                  {requestModalItem.category} · {requestModalItem.quantity} {requestModalItem.unit} available
                </small>
              </div>
            </div>

            {requestError && (
              <div className="modal-error-alert">
                <AlertTriangle size={16} />
                <span>{requestError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitRequest} className="rescue-modal-form">
              <div className="form-group">
                <label htmlFor="requesterName">Your Name / Organization *</label>
                <input
                  id="requesterName"
                  type="text"
                  placeholder="e.g. Community Center or Jane Doe"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="requestedQuantity">
                  Requested Quantity (Max: {requestModalItem.quantity} {requestModalItem.unit}) *
                </label>
                <input
                  id="requestedQuantity"
                  type="number"
                  min="1"
                  max={requestModalItem.quantity}
                  value={requestedQuantity}
                  onChange={(e) => setRequestedQuantity(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="requesterMessage">Optional Message / Pickup Details</label>
                <textarea
                  id="requesterMessage"
                  rows="3"
                  placeholder="e.g. Can pick up today at 4:30 PM..."
                  value={requesterMessage}
                  onChange={(e) => setRequesterMessage(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeRequestModal}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  <Send size={16} /> Submit Rescue Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Safety & Demo Disclaimer */}
      <div className="rescue-disclaimer">
        <AlertTriangle size={17} />
        <p>
          Expiry-date eligibility is a basic guideline, not a food-safety certificate.
          Always inspect food freshness prior to consumption or donation. This application
          uses browser local storage for demonstration of the redistribution workflow.
        </p>
      </div>
    </div>
  );
}
