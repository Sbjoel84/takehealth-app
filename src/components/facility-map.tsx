import { useMemo } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import type { LiveFacility } from "@/lib/market";
import { createStyles, radius } from "@/theme";

/** The map library, at a fixed version. The phone refuses it if a single byte has changed. */
const LEAFLET = "https://unpkg.com/leaflet@1.9.4/dist/leaflet";

const page = (points: object[]) => `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<meta name="referrer" content="origin">
<link rel="stylesheet" href="${LEAFLET}.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin>
<style>html,body,#map{height:100%;margin:0}.pin{box-sizing:border-box;border-radius:50%;background:#246131;border:3px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.5)}button{font:600 15px sans-serif;color:#246131;background:none;border:0;padding:8px 0}</style>
<div id="map"></div>
<script src="${LEAFLET}.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin></script>
<script>
const points = ${JSON.stringify(points).replace(/</g, "\\u003c")};
const map = L.map("map").setView([9.08, 8.67], 6);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(map);
const icon = L.divIcon({ className: "pin", iconSize: [24, 24] });
for (const p of points) {
  // Set as text, never as HTML: facilities write their own names.
  const open = document.createElement("button");
  open.textContent = p.name;
  open.onclick = () => window.ReactNativeWebView.postMessage(p.id);
  L.marker([p.lat, p.lng], { icon, alt: p.name }).addTo(map).bindPopup(open);
}
if (points.length) map.fitBounds(points.map((p) => [p.lat, p.lng]), { padding: [30, 30], maxZoom: 15 });
</script>`;

/** Facilities as pins. Tapping a pin's name opens the facility. */
export function FacilityMap({
  facilities,
  site,
  onOpen,
}: {
  facilities: LiveFacility[];
  /** Map tiles are asked for in the website's name. */
  site: string;
  onOpen: (id: string) => void;
}) {
  const styles = useStyles();
  const html = useMemo(
    () =>
      page(
        facilities
          .filter((f) => f.lat != null && f.lng != null)
          .map(({ id, name, lat, lng }) => ({ id, name, lat, lng })),
      ),
    [facilities],
  );
  return (
    <View style={styles.box}>
      <WebView
        accessibilityLabel="Map of facilities"
        source={{ html, baseUrl: site }}
        originWhitelist={["*"]}
        // Links on the map, such as the attribution, must not replace it.
        onShouldStartLoadWithRequest={(r) => r.url === "about:blank" || r.url.startsWith(site)}
        onMessage={(e) => {
          const id = e.nativeEvent.data;
          if (facilities.some((f) => f.id === id)) onOpen(id);
        }}
        nestedScrollEnabled
      />
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  box: {
    height: 440,
    overflow: "hidden",
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
}));
