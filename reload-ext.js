// Temporary helper: reloads the extension when the options page is opened with ?reload=1
if (new URLSearchParams(location.search).get("reload") === "1") {
  try {
    chrome.runtime.reload();
  } catch (e) {
    console.error("reload failed", e);
  }
}
