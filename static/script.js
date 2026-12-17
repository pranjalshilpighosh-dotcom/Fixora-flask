<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Fixora — Local Skilled Worker Marketplace</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="{{ url_for('static', filename='style.css') }}" />
</head>
<body>
  <div class="page-wrapper">

    <!-- Top Header Bar -->
    <header class="topbar">
      <div class="topbar-left">
        <div class="topbar-title-row">
          <span class="topbar-icon" aria-hidden="true">🔧</span>
          <h1 class="topbar-brand">Fixora</h1>
        </div>
        <p class="topbar-sub">Local Skilled Worker Marketplace • Transparent Pricing • OTP Safety</p>
      </div>
      <div class="topbar-right">
        <span class="badge-247">24/7<br />Service</span>
      </div>
    </header>

    <!-- Hero Banner -->
    <section class="hero-card">
      <h2 class="hero-title">Fixora</h2>
      <p class="hero-services">
        Home &amp; Local Services — Plumber, Electrician, Mason, Carpenter, Painter &amp; AC Mechanic
      </p>
      <p class="hero-features">
        Verified Skilled Workers • Clear Price Breakdown • Safe Service OTP
      </p>
    </section>

    <!-- Quick Services Filter -->
    <section class="quick-services" aria-label="Quick Services">
      <h3 class="section-heading">Quick Services (click to filter)</h3>
      <div class="service-btn-list" id="quickServiceList">
        <button type="button" class="service-btn active" data-service="Plumber">
          <span class="srv-icon" aria-hidden="true">🔧</span>
          <span>Plumber</span>
        </button>
        <button type="button" class="service-btn" data-service="Electrician">
          <span class="srv-icon" aria-hidden="true">⚡</span>
          <span>Electrician</span>
        </button>
        <button type="button" class="service-btn" data-service="Mason">
          <span class="srv-icon" aria-hidden="true">🧱</span>
          <span>Mason</span>
        </button>
        <button type="button" class="service-btn" data-service="Carpenter">
          <span class="srv-icon" aria-hidden="true">🪑</span>
          <span>Carpenter</span>
        </button>
        <button type="button" class="service-btn" data-service="Painter">
          <span class="srv-icon" aria-hidden="true">🎨</span>
          <span>Painter</span>
        </button>
        <button type="button" class="service-btn" data-service="AC Mechanic">
          <span class="srv-icon" aria-hidden="true">❄️</span>
          <span>AC Mechanic</span>
        </button>
      </div>
    </section>

    <hr class="divider" />

    <!-- Mode Switcher -->
    <nav class="mode-section" id="modeSelector" aria-label="Application Modes">
      <label class="radio-option selected">
        <input type="radio" name="appMode" value="Book Worker" checked />
        <span class="radio-dot"></span>
        <span class="radio-label">Book Worker</span>
      </label>

      <label class="radio-option">
        <input type="radio" name="appMode" value="Join as Worker" />
        <span class="radio-dot"></span>
        <span class="radio-label">Join as Worker</span>
      </label>

      <label class="radio-option">
        <input type="radio" name="appMode" value="Worker Portal" />
        <span class="radio-dot"></span>
        <span class="radio-label">Worker Portal</span>
      </label>

      <label class="radio-option">
        <input type="radio" name="appMode" value="My Bookings" />
        <span class="radio-dot"></span>
        <span class="radio-label">My Bookings</span>
      </label>
    </nav>

    <!-- Main Dynamic Content -->
    <main class="booking-section">
      <h2 class="booking-heading" id="mainFormHeading">Available Skilled Workers Near You</h2>

      <!-- 1. Book Worker -->
      <section id="view-book-worker" class="mode-view active-view">
        <form id="fixoraForm" class="form-stack">
          <div class="field-group">
            <label for="serviceSelect" class="field-label">Select Service</label>
            <select id="serviceSelect" name="service" class="field-input select-input">
              <option value="Plumber" selected>Plumber</option>
              <option value="Electrician">Electrician</option>
              <option value="Mason">Mason</option>
              <option value="Carpenter">Carpenter</option>
              <option value="Painter">Painter</option>
              <option value="AC Mechanic">AC Mechanic</option>
            </select>
          </div>

          <div class="field-group">
            <label for="areaInput" class="field-label">Filter by Area (optional)</label>
            <input
              type="text"
              id="areaInput"
              name="area"
