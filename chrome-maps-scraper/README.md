# Chrome Maps Scraper

## Overview
Chrome Maps Scraper is a Chrome extension designed to scrape data from maps, specifically targeting information about restaurants. The extension allows users to easily extract details such as name, rating, reviews, and address with a simple click of a button.

## Features
- Scrapes restaurant information from maps.
- Displays scraped data in a user-friendly popup.
- Easy to install and use.

## Installation
1. Clone the repository:
   ```
   git clone https://github.com/yourusername/chrome-maps-scraper.git
   ```
2. Navigate to the project directory:
   ```
   cd chrome-maps-scraper
   ```
3. Open Chrome and go to `chrome://extensions/`.
4. Enable "Developer mode" in the top right corner.
5. Click on "Load unpacked" and select the `chrome-maps-scraper` directory.

## Usage
1. Click on the Chrome extension icon in the toolbar.
2. In the popup, click the "Scrap" button to initiate data scraping.
3. The scraped information will be displayed in the popup.

## Development
- The project uses standard web technologies: HTML, CSS, and JavaScript.
- The source code is organized into the following structure:
  - `manifest.json`: Metadata for the Chrome extension.
  - `src/background.js`: Background script for managing events.
  - `src/content/maps-scraper.js`: Content script for scraping data.
  - `src/popup/popup.html`: HTML structure for the popup.
  - `src/popup/popup.js`: Logic for handling popup interactions.
  - `src/popup/popup.css`: Styles for the popup.
  - `src/utils/dom-utils.js`: Utility functions for DOM manipulation.

## Contributing
Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License
This project is licensed under the MIT License. See the LICENSE file for more details.