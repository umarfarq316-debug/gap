"use strict";

var server = require("server");
var cookieUtil = require("*/cartridge/scripts/helpers/cookieUtils");
var preferences = require("*/cartridge/scripts/helpers/preference");

server.get("GetRecommendations", function (req, res, next) {
    var recommenderName = req.querystring.recommender;
    var einsteinEndPoints = preferences.getBrandValueFromJson("einstein-endpoints");
    var clientId = preferences.getValue("x-cq-client-id");
    var cookieId = cookieUtil.getCookie("dwanonymous_60331c1b24ae84cf83037f119f1d45cb");

    var userId;
    var cookieValue = cookieUtil.getCookie("cquid");
    if (cookieValue.value !== "||") {
        userId = getLastValueFromCookie(cookieValue);
    }

    // Prepare API payload
    var payload = {
        products: [],
        categories: [],
        rules : [einsteinEndPoints.rules],
        userId: userId || "",
        cookieId: cookieId.value || "",
        clientIp: "",
        clientUserAgent:"",
        realm: "" 
    };
   
    // Construct API endpoint
    var apiUrl = (recommenderName === "viewed-recently") ? einsteinEndPoints.viewedRecently : einsteinEndPoints.productToProduct;

    var HTTPClient = require("dw/net/HTTPClient");
    var httpClient = new HTTPClient();
    httpClient.setTimeout(5000);

    httpClient.setRequestHeader("x-cq-client-id", clientId);
    httpClient.setRequestHeader("content-type", "application/json");
    try {
        httpClient.open("POST", apiUrl); // Specify POST method and endpoint URL
        httpClient.send(JSON.stringify(payload)); // Send the JSON stringified payload

        if (httpClient.statusCode === 200) {
            var response = JSON.parse(httpClient.text);
            res.json({ recommendations: response });
        } else {
            res.setStatusCode(httpClient.statusCode);
            res.json({ error: true, message: "Failed to fetch recommendations", status: httpClient.statusCode });
        }
    } catch (e) {
        res.setStatusCode(500);
        res.json({ error: true, message: "Internal server error", details: e.message });
    }

    next();
});

function getLastValueFromCookie(cookieString) {
    if (!cookieString) {
        return null;
    }

    // Split the cookie string by the '|' character
    const parts = cookieString.value.split("|");

    // Return the last element in the array
    return parts[parts.length - 1];
}

module.exports = server.exports();
