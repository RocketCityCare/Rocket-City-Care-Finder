import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapMarkerPayload {
  slug: string;
  name: string;
  city: string;
  category: string | null;
  availabilityLabel: string;
  isFeatured: boolean;
  isPremium: boolean;
  badgeLabel: string | null;
  latitude: number;
  longitude: number;
}

export interface MapConfigPayload {
  mode: 'directory' | 'single';
  markers: MapMarkerPayload[];
}

const HUNTSVILLE_CENTER: [number, number] = [34.7304, -86.5861];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function safeProviderPath(slug: string): string | null {
  const cleaned = slug.trim().toLowerCase();
  if (!cleaned || cleaned.length > 200 || !SLUG_RE.test(cleaned)) return null;
  return `/providers/${cleaned}`;
}

function createPinIcon(isHighlighted: boolean): L.DivIcon {
  const fill = isHighlighted ? '#C59B43' : '#1B4332';
  const stroke = isHighlighted ? '#12281E' : '#FFFFFF';
  const innerDot = isHighlighted ? '#12281E' : '#FAF6F0';

  const wrapper = document.createElement('div');
  wrapper.className = isHighlighted ? 'rccf-map-pin rccf-map-pin--featured' : 'rccf-map-pin';
  wrapper.setAttribute('aria-hidden', 'true');

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 28 36');
  svg.setAttribute('width', '28');
  svg.setAttribute('height', '36');

  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute(
    'd',
    'M14 1.5C7.1 1.5 1.5 7.1 1.5 14c0 9.1 10.7 19.3 11.9 20.4a.9.9 0 0 0 1.2 0C15.8 33.3 26.5 23.1 26.5 14 26.5 7.1 20.9 1.5 14 1.5Z',
  );
  path.setAttribute('fill', fill);
  path.setAttribute('stroke', stroke);
  path.setAttribute('stroke-width', '2');

  const circle = document.createElementNS(svgNS, 'circle');
  circle.setAttribute('cx', '14');
  circle.setAttribute('cy', '13.5');
  circle.setAttribute('r', '4.5');
  circle.setAttribute('fill', innerDot);

  svg.appendChild(path);
  svg.appendChild(circle);
  wrapper.appendChild(svg);

  return L.divIcon({
    html: wrapper,
    className: 'rccf-map-pin-icon',
    iconSize: [28, 36],
    iconAnchor: [14, 35],
    popupAnchor: [0, -32],
  });
}

function buildPopupElement(marker: MapMarkerPayload, mode: 'directory' | 'single'): HTMLElement {
  const container = document.createElement('div');
  container.className = 'rccf-map-popup';

  if (marker.badgeLabel || marker.isFeatured || marker.isPremium) {
    const badge = document.createElement('span');
    badge.className = 'rccf-map-popup__badge';
    badge.textContent = marker.badgeLabel || (marker.isPremium ? 'Premium' : 'Featured');
    container.appendChild(badge);
  }

  const title = document.createElement('strong');
  title.className = 'rccf-map-popup__title';
  title.textContent = marker.name;
  container.appendChild(title);

  const metaParts: string[] = [];
  if (marker.city) metaParts.push(marker.city);
  if (marker.category) metaParts.push(marker.category);
  if (metaParts.length > 0) {
    const meta = document.createElement('p');
    meta.className = 'rccf-map-popup__meta';
    meta.textContent = metaParts.join(' · ');
    container.appendChild(meta);
  }

  const avail = document.createElement('p');
  avail.className = 'rccf-map-popup__availability';
  avail.textContent = marker.availabilityLabel;
  container.appendChild(avail);

  if (mode === 'directory') {
    const href = safeProviderPath(marker.slug);
    if (href) {
      const link = document.createElement('a');
      link.className = 'rccf-map-popup__link';
      link.setAttribute('href', href);
      link.textContent = 'View listing';
      container.appendChild(link);
    }
  }

  return container;
}

function mountProviderMap(root: HTMLElement): void {
  if (root.dataset.mapInitialized === 'true') return;
  const dataEl = root.querySelector<HTMLScriptElement>('script[data-rccf-map-data]');
  const canvasEl = root.querySelector<HTMLElement>('[data-rccf-map-canvas]');
  if (!dataEl || !canvasEl) return;

  let payload: MapConfigPayload;
  try {
    payload = JSON.parse(dataEl.textContent || '{}') as MapConfigPayload;
  } catch {
    return;
  }

  const markers = Array.isArray(payload.markers)
    ? payload.markers.filter(
        (m) =>
          typeof m.latitude === 'number' &&
          typeof m.longitude === 'number' &&
          Number.isFinite(m.latitude) &&
          Number.isFinite(m.longitude) &&
          m.latitude >= -90 &&
          m.latitude <= 90 &&
          m.longitude >= -180 &&
          m.longitude <= 180,
      )
    : [];

  const mode = payload.mode === 'single' ? 'single' : 'directory';

  const map = L.map(canvasEl, {
    scrollWheelZoom: false,
    attributionControl: true,
  });

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer" target="_blank">OpenStreetMap</a> contributors',
  }).addTo(map);

  const bounds = L.latLngBounds([]);
  const canvasWidth = canvasEl.clientWidth || 320;
  const popupMaxWidth = Math.max(140, Math.min(240, canvasWidth - 108));
  const popupMinWidth = Math.min(160, popupMaxWidth);

  for (const item of markers) {
    const isHighlighted = Boolean(item.isFeatured || item.isPremium);
    const leafletMarker = L.marker([item.latitude, item.longitude], {
      icon: createPinIcon(isHighlighted),
      title: item.name,
      zIndexOffset: isHighlighted ? 500 : 0,
    });
    leafletMarker.bindPopup(buildPopupElement(item, mode), {
      maxWidth: popupMaxWidth,
      minWidth: popupMinWidth,
      autoPanPaddingTopLeft: L.point(52, 16),
      autoPanPaddingBottomRight: L.point(16, 16),
    });
    leafletMarker.addTo(map);
    bounds.extend([item.latitude, item.longitude]);
  }

  if (markers.length === 0) {
    map.setView(HUNTSVILLE_CENTER, 11);
  } else if (markers.length === 1) {
    map.setView([markers[0].latitude, markers[0].longitude], mode === 'single' ? 15 : 14);
  } else {
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
  }

  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-rccf-map-toggle]');
  const bodyEl = root.querySelector<HTMLElement>('[data-rccf-map-body]');
  if (toggleBtn && bodyEl) {
    toggleBtn.addEventListener('click', () => {
      const isHidden = bodyEl.hasAttribute('hidden');
      if (isHidden) {
        bodyEl.removeAttribute('hidden');
        toggleBtn.setAttribute('aria-expanded', 'true');
        toggleBtn.textContent = 'Hide map';
        requestAnimationFrame(() => {
          map.closePopup();
          map.invalidateSize();
          if (markers.length > 1) {
            map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
          }
        });
      } else {
        map.closePopup();
        bodyEl.setAttribute('hidden', '');
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.textContent = 'Show map';
      }
    });
  }

  root.dataset.mapInitialized = 'true';
}

export function initAllProviderMaps(): void {
  const roots = document.querySelectorAll<HTMLElement>('[data-rccf-map]');
  roots.forEach((root) => mountProviderMap(root));
}
