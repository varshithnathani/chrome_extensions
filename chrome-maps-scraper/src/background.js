// This file serves as the background script for the extension. It manages events and can communicate with content scripts and the popup.

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "scrapeData") {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            chrome.tabs.sendMessage(tabs[0].id, { action: "startScraping" }, (response) => {
                sendResponse(response);
            });
        });
        return true; // Indicates that the response will be sent asynchronously
    }
});