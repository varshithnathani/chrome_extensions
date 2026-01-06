function getElementText(selector) {
    const element = document.querySelector(selector);
    return element ? element.innerText : null;
}

function getElementsText(selector) {
    const elements = document.querySelectorAll(selector);
    return Array.from(elements).map(element => element.innerText);
}

function getElementAttribute(selector, attribute) {
    const element = document.querySelector(selector);
    return element ? element.getAttribute(attribute) : null;
}

function getElementsAttributes(selector, attribute) {
    const elements = document.querySelectorAll(selector);
    return Array.from(elements).map(element => element.getAttribute(attribute));
}

export { getElementText, getElementsText, getElementAttribute, getElementsAttributes };