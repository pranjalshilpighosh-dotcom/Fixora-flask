let currentState = {
    all_workers_count: 0,
    workers: [],
    all_workers: [],
    bookings: [],
    active_booking: null,
};

let activeTab = "Book Worker";
let manualTrackingView = false;

function showAlert(message, type = "info") {
    const alertBox = document.getElementById("alertBox");
    alertBox.textContent = message;
    alertBox.className = `alert alert-${type}`;
}

function clearAlert() {
    const alertBox = document.getElementById("alertBox");
    alertBox.textContent = "";
    alertBox.className = "alert hidden";
}

function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll(".nav-tab").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `tab-${tabName}`);
    });
}

function updateJoinEstimate() {
    const priceVal = parseInt(document.getElementById("joinPrice").value || "0", 10);
    const inspVal = parseInt(document.getElementById("joinInspection").value || "0", 10);
    document.getElementById("joinEstimateText").textContent =
        `Estimated starting charge shown to customers: Rs ${priceVal + inspVal}`;
}

async function fetchState() {
    const service = document.getElementById("serviceSelect").value;
    const area = document.getElementById("areaInput").value;
    const maxPrice = document.getElementById("maxPriceInput").value;
    const ignoreBudget = document.getElementById("anyBudgetCheck").checked;
    const urgent = document.getElementById("urgentCheck").checked;

    const params = new URLSearchParams({
        service,
        area,
        max_price: maxPrice,
        ignore_budget: String(ignoreBudget),
        urgent: String(urgent),
    });

    const res = await fetch(`/api/state?${params.toString()}`);
    currentState = await res.json();

    renderTracking();
    renderWorkers();
    renderWorkerPortal();
    renderBookings();
}

function renderTracking() {
    const section = document.getElementById("liveTrackingSection");
    const b = currentState.active_booking;

    if (!b && !manualTrackingView) {
        section.classList.add("hidden");
        section.innerHTML = "";
        return;
    }

    if (!b) {
        section.classList.add("hidden");
        return;
    }

    const workerObj = currentState.all_workers.find((w) => w.id === b.worker_id) || {};
    const phone = workerObj.phone || "N/A";
    const area = workerObj.area || b.address;

    section.classList.remove("hidden");
    section.innerHTML = `
        <div class="livebox">
            <h3>${b.worker_name} (${b.work}) is Assigned &amp; On The Way!</h3>
            <p><b>Service:</b> ${b.work} | <b>Total Charge:</b> Rs ${b.total_price} | <b>Phone:</b> ${phone} | <b>Area:</b> ${area}</p>
            <p>Booking Confirmed &rarr; Technician Assigned &rarr; Heading to Your Address &rarr; Start Work with OTP</p>
        </div>
        <div class="progress-track">
            <div class="progress-fill"></div>
        </div>
        <div class="tracking-controls">
            <div>
                <label>Share this Service OTP when the worker arrives:</label>
                <div class="otpbox">${b.otp}</div>
            </div>
            <div>
                <label for="liveRatingSelect">Rate worker after work is done:</label>
                <select id="liveRatingSelect" style="width:100%; padding:10px; border-radius:8px; border:1px solid #CBD5E1; margin-top:6px;">
                    <option value="5.0" selected>5.0 Stars</option>
                    <option value="4.5">4.5 Stars</option>
                    <option value="4.0">4.0 Stars</option>
                    <option value="3.5">3.5 Stars</option>
                    <option value="3.0">3.0 Stars</option>
                    <option value="2.0">2.0 Stars</option>
                    <option value="1.0">1.0 Star</option>
                </select>
                <div class="tracking-btns">
                    <button type="button" class="btn-gold" id="completeBookingBtn">Work Completed</button>
                    <button type="button" class="btn-gold" id="cancelBookingBtn">Cancel Booking</button>
                </div>
            </div>
        </div>
        <hr class="divider">
    `;

    document.getElementById("completeBookingBtn").addEventListener("click", async () => {
        const ratingVal = document.getElementById("liveRatingSelect").value;
        const res = await fetch(`/api/bookings/${b.id}/complete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rating: ratingVal }),
        });
        const data = await res.json();
        manualTrackingView = false;
        showAlert(data.message, "success");
        await fetchState();
    });

    document.getElementById("cancelBookingBtn").addEventListener("click", async () => {
        const res = await fetch(`/api/bookings/${b.id}/cancel`, {
            method: "POST",
        });
        const data = await res.json();
        manualTrackingView = false;
        showAlert(data.message, "warning");
        await fetchState();
    });
}

function renderWorkers() {
    const container = document.getElementById("workersList");
    const service = document.getElementById("serviceSelect").value;

    if (currentState.all_workers_count === 0) {
        container.innerHTML = `<div class="alert alert-info">No workers are registered on Fixora yet. Go to Join as Worker to add real workers.</div>`;
        return;
    }

    if (currentState.workers.length === 0) {
        container.innerHTML = `<div class="alert alert-info">No online ${service} matches your current filter. Try ticking Any Budget, clearing the area filter, or checking Worker Portal to set workers Online.</div>`;
        return;
    }

    container.innerHTML = "";
    currentState.workers.forEach((w) => {
        const urgentLine = w.emergency_fee > 0 ? ` + Urgent Fee Rs ${w.emergency_fee}` : "";

        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
            <h3>${w.name} <span class="badge">SKILLED WORKER</span><span class="online-pill">AVAILABLE</span></h3>
            <p>${w.rating} (${w.jobs} jobs completed) | ${w.exp} | Commute: ${w.vehicle}</p>
            <p><b>${w.work}</b> | Area: ${w.area} | Phone: ${w.phone}</p>
            <div class="breakdown">
                <b>Service Estimate:</b> Base Charge Rs ${w.price} + Inspection/Visit Rs ${w.inspection_fee}${urgentLine}
            </div>
            <p><span class="price">Total: Rs ${w.total_price}</span></p>
            <p style="color:#059669; font-size:13px; margin-bottom:0;">Ready for Visit &bull; OTP Verified Work</p>
        `;

        const actions = document.createElement("div");
        actions.className = "card-actions";
        actions.innerHTML = `
            <button type="button" class="btn-gold book-btn">Book Worker</button>
            <button type="button" class="btn-gold track-btn">Visit Status</button>
            <button type="button" class="btn-gold call-btn">Call</button>
            <div class="pay-group">
                <select class="pay-select">
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                </select>
                <button type="button" class="btn-gold pay-btn">Select</button>
            </div>
        `;

        const paySelect = actions.querySelector(".pay-select");

        actions.querySelector(".book-btn").addEventListener("click", async () => {
            const customerName = document.getElementById("customerNameInput").value.trim();
            const customerAddress = document.getElementById("customerAddressInput").value.trim();
            const urgent = document.getElementById("urgentCheck").checked;

            if (!customerName || !customerAddress) {
                showAlert("Please enter Your Name and Address above before booking.", "warning");
                return;
            }

            const res = await fetch("/api/bookings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    worker_id: w.id,
                    customer_name: customerName,
                    address: customerAddress,
                    payment: paySelect.value,
                    urgent,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                showAlert(data.message || "Booking failed.", "error");
                return;
            }
            manualTrackingView = true;
            showAlert(data.message, "success");
            await fetchState();
        });

        actions.querySelector(".track-btn").addEventListener("click", () => {
            manualTrackingView = true;
            renderTracking();
            window.scrollTo({ top: 0, behavior: "smooth" });
        });

        actions.querySelector(".call-btn").addEventListener("click", () => {
            showAlert(`Call ${w.name} at ${w.phone}`, "info");
        });

        actions.querySelector(".pay-btn").addEventListener("click", () => {
            showAlert(`${paySelect.value} selected`, "success");
        });

        container.appendChild(card);
        container.appendChild(actions);
    });
}

function renderWorkerPortal() {
    const container = document.getElementById("workerPortalList");
    if (currentState.all_workers.length === 0) {
        container.innerHTML = `<div class="alert alert-info">No workers registered on Fixora yet. Add workers in Join as Worker.</div>`;
        return;
    }

    container.innerHTML = "";
    currentState.all_workers.forEach((w) => {
        const isOnline = w.is_online === 1;
        const badge = isOnline
            ? `<span class="online-pill">AVAILABLE</span>`
            : `<span class="offline-pill">OFF DUTY</span>`;

        const row = document.createElement("div");
        row.className = "portal-row";
        row.innerHTML = `
            <div class="card" style="padding:14px 18px;">
                <b style="color:#D97706;">${w.name}</b> ${badge} &mdash;
                <b>${w.work}</b> | Area: ${w.area} |
                Base: Rs ${w.price} (+Rs ${w.inspection_fee} visit) | ${w.rating} (${w.jobs} jobs)
            </div>
            <label class="inline-check" style="background:#FFFFFF; padding:12px 14px; border-radius:10px; border:1px solid #CBD5E1;">
                <input type="checkbox" class="duty-toggle" ${isOnline ? "checked" : ""}>
                <span>On Duty</span>
            </label>
        `;

        row.querySelector(".duty-toggle").addEventListener("change", async (e) => {
            await fetch(`/api/workers/${w.id}/duty`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ is_online: e.target.checked }),
            });
            await fetchState();
        });

        container.appendChild(row);
    });
}

function renderBookings() {
    const container = document.getElementById("bookingsList");
    if (currentState.bookings.length === 0) {
        container.innerHTML = `<div class="alert alert-info">No service bookings on Fixora yet.</div>`;
        return;
    }

    container.innerHTML = "";
    currentState.bookings.forEach((b) => {
        const ratingStr = b.rating !== null && b.rating !== undefined ? ` | Rated: ${b.rating}` : "";
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
            <b><span style="color:#D97706;">${b.worker_name}</span></b> (${b.work}) &mdash; <span style="color:#059669; font-weight:700;">Total Rs ${b.total_price}</span>
            <br><small>Breakdown: Base Rs ${b.base_price} + Visit Rs ${b.inspection_fee} + Urgent Rs ${b.emergency_fee}</small>
            <br><small>Customer: ${b.customer_name} (${b.address}) | Payment: ${b.payment} | Status: <b>${b.status}</b>${ratingStr}</small>
        `;
        container.appendChild(card);
    });
}

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
            clearAlert();
            switchTab(btn.dataset.tab);
        });
    });

    document.querySelectorAll(".quick-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
            const srv = btn.dataset.service;
            document.getElementById("serviceSelect").value = srv;
            document.getElementById("joinWork").value = srv;
            switchTab("Book Worker");
            await fetchState();
        });
    });

    ["serviceSelect", "areaInput", "maxPriceInput", "anyBudgetCheck", "urgentCheck"].forEach((id) => {
        document.getElementById(id).addEventListener("input", fetchState);
        document.getElementById(id).addEventListener("change", fetchState);
    });

    document.getElementById("joinPrice").addEventListener("input", updateJoinEstimate);
    document.getElementById("joinInspection").addEventListener("input", updateJoinEstimate);

    document.getElementById("joinWorkerForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            name: document.getElementById("joinName").value,
            phone: document.getElementById("joinPhone").value,
            work: document.getElementById("joinWork").value,
            price: document.getElementById("joinPrice").value,
            area: document.getElementById("joinArea").value,
            inspection_fee: document.getElementById("joinInspection").value,
            vehicle: document.getElementById("joinVehicle").value,
            exp: document.getElementById("joinExp").value,
        };

        const res = await fetch("/api/workers", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        const data = await res.json();

        if (!res.ok) {
            showAlert(data.message || "Could not register worker.", "error");
            return;
        }

        document.getElementById("serviceSelect").value = payload.work;
        document.getElementById("joinWorkerForm").reset();
        updateJoinEstimate();
        showAlert(data.message, "success");
        await fetchState();
    });

    fetchState();
});