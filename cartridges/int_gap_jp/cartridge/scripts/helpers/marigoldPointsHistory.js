"use strict";

var Logger = require("dw/system/Logger").getLogger("MarigoldPointHistory", "pointsHistory");
var Resource = require("dw/web/Resource");
var JSONHelper = require("*/cartridge/scripts/helpers/json");
var Calendar = require('dw/util/Calendar');
var StringUtils = require('dw/util/StringUtils');


function getPointsHistory(page) {
    var marigoldAPI = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
    var apiHistoryObj = null;
    try {
        apiHistoryObj = marigoldAPI.getPointsHistory(page);

        if (!apiHistoryObj || !apiHistoryObj.success) {
            return null;
        }
        var processedData = getRewardActivityData(apiHistoryObj);

        // Only fetch summary for the first page load
        if (parseInt(page, 10) === 1) {
            var summaryResponse = marigoldAPI.getMemberSummary();
            if (summaryResponse && summaryResponse.success && summaryResponse.data) {
                processedData.summary = getPointBalanceAndExpiry(summaryResponse.data);
            }
        }
        return processedData;
    } catch (error) {
        Logger.error("Error occurred while fetching points history from Marigold service. Error {0}, Stack Trace:{1}", error.message, error.stack);
    }
}

function getRewardActivityData(response) {
    var activitiesArray = [];

    if (!response || !response.data || !Array.isArray(response.data.activities)) {
        return activitiesArray;
    }

    response.data.activities.forEach(function (activity) {
        var details = activity.details || {};

        activitiesArray.push({
            label: buildActivityLabel(activity),
            brand_key: getBrandKeyFromPlaceName(details.sl_place_name),
            granted_points: formatPoints(activity.metric_amount) || '0',
            granted_date: formatDate(activity.activity_ts) || '',
            online_order_number: details.sl_transaction_id || '',
            order_type: details.sl_transaction_source || '',
            activity_type: details.sl_type || ''
        });
    });

    return {
        activities: activitiesArray,
        totalCount: response.data.total_entries,
        totalPages: response.data.total_pages
    };
}

function formatDate(dateStr) {
    if (!dateStr) {
        return '';
    }

    try {
        var cal = new Calendar(new Date(dateStr));
        return StringUtils.formatCalendar(cal, 'yyyy/MM/dd');
    } catch (e) {
        return '';
    }
}

function getBrandKeyFromPlaceName(placeName) {
    if (!placeName) {
        return '';
    }

    var name = placeName.toLowerCase();

    if (name.indexOf('gap') === 0) {
        return 'gap';
    }

    if (name.indexOf('br') === 0) {
        return 'br';
    }

    return '';
}

function buildActivityLabel(activity) {
    if (!activity) {
        return '';
    }

    // If return, always show just "返品"
    if (activity.type_name === 'sl_return') {
        return  '返品';
    }

    var details = activity.details;
    if (!details) {
        return '';
    }

    var label = details.sl_label || '';
    if (!label) {
        return '';
    }

    var location = details.sl_location || '';

    if (location) {
        return location + ' ' + label;
    }

    return label;
}

function getPointBalanceAndExpiry(summaryData) {
    if (!summaryData) {
        return { balance: 0, expiry_date: '' };
    }

    var balance = 0;
    if (summaryData.metrics && summaryData.metrics.point) {
        balance = summaryData.metrics.point.balance || 0;
    }
    var expiryDate = '';
    var rule = summaryData.metric_expiration && summaryData.metric_expiration["Point Expiration Rule"];
    if (rule && rule.point && rule.point.next_expiration_date) {
        expiryDate = formatDate(rule.point.next_expiration_date);
    }

    return {
        balance: balance,
        expiry_date: expiryDate
    };
}

function formatPoints(amount) {
    var value = parseInt(amount, 10) || 0;
 
    if (value > 0) {
        return '+' + value;
    }
 
    return value.toString(); // negative already has "-"
}

module.exports = {
    getPointsHistory: getPointsHistory
}