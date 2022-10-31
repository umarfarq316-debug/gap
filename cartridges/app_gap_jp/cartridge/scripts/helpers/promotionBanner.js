"use strict";

/**
 * @module promoBanner.js
 * Helper module to safe return contents, flags and date object for the header promotion banners
 */

//API Includes
var PromotionMgr = require("dw/campaign/PromotionMgr");
var Resource = require("dw/web/Resource");
var Content = require("dw/content/Content");

/**
 * @constructor PromoBannerUtil
 * @description Constructs the utility class for header promotion banner
 * @param {dw.campaign.SlotContent} slotcontent
 */
function PromoBannerUtil(slotcontent) {
    var contents = slotcontent.getContent();
    this.slotcontent = slotcontent;
    this.contents =  contents.size() !== 0 ? contents.toArray() : null;
    this.attrs = !empty(this.contents) ? this.contents[0].getCustom() : {};

    var promotionID = "promotionID" in this.attrs && !empty(this.attrs.promotionID) ? this.attrs.promotionID : null;
    var promotion = !empty(promotionID) ? PromotionMgr.getPromotion(promotionID) : null;
    this.campaign = !empty(promotion) && promotion.isEnabled() ? promotion.getCampaign() : null;
}

PromoBannerUtil.prototype.getAttrValue = function (attrKey) {
    if (attrKey in this.attrs && !empty(this.attrs[attrKey])) {
        return this.attrs[attrKey];
    }
    return null;
};

PromoBannerUtil.prototype.isCountDownClockEnabled = function () {
    return this.getAttrValue("countDownTimerEnabled") || false;
};

PromoBannerUtil.prototype.getCalloutMsg = function () {
    return this.slotcontent.getCalloutMsg();
};

PromoBannerUtil.prototype.getCountDownClockCalloutMsg = function () {
    return this.getAttrValue("countDownTimerCalloutMsg") || this.getResource("countdown.message");
};

PromoBannerUtil.prototype.getCountDownEventType = function () {
    var eventType = this.getAttrValue("countDownEventType");
    return !empty(eventType) ? eventType.value : 0;
};

PromoBannerUtil.prototype.getCountDownStartAndEndTime = function () {
    var Enum = require("~/cartridge/scripts/helpers/enum");
    var countDownEvent = Enum.PromotionCountdownEventType;
    var startTime = null;
    var endTime = null;
    if (!empty(this.campaign)) {
        switch (this.getCountDownEventType()) {
            case countDownEvent.FromCampaignStartsToEnds:
                startTime = this.campaign.getStartDate();
                endTime = this.campaign.getEndDate();
                break;
            case countDownEvent.UntilCampaignStarts:
                startTime = new Date();
                endTime = this.campaign.getStartDate();
                break;
            case countDownEvent.UntilCampaignEnds:
                startTime = new Date();
                endTime = this.campaign.getEndDate();
                break;
            default:
                startTime = new Date();
                endTime = new Date();
                break;
        }
    }

    return {
        startDateTime: startTime,
        endDateTime: endTime
    };
};

PromoBannerUtil.prototype.getResource = function (key) {
    return Resource.msg("header.promotion." + key, "common", null).replace(/"/g, "");
};

PromoBannerUtil.prototype.getBannerUIConfig = function () {
    return {
        bannerBackground: this.getAttrValue("bannerBackgroundColor") || this.getResource("banner.background"),
        timerBackgroundColor: this.getAttrValue("countDownBackgroundColor") || this.getResource("timer.background"),
        bannerTextColor: this.getAttrValue("bannerTextColor") || this.getResource("banner.textColor"),
        timerTextColor: this.getAttrValue("countDownTextColor") || this.getResource("timer.textColor"),
        bannerTitleTag: this.getAttrValue("bannerTitleTag") || this.getResource("banner.title.tag"),
        bannerTextSize: this.getAttrValue("bannerTextFontSize") || this.getResource("banner.text.size")
    };
};

PromoBannerUtil.prototype.getBannerTitle = function () {
    return this.getAttrValue("bannerTitle");
};

PromoBannerUtil.prototype.getBannerTitleLink = function () {
    return this.getAttrValue("bannerTitleLink") || "";
};

PromoBannerUtil.prototype.getBannerTextContent = function () {
    return this.getAttrValue("bannerTextContent");
};

PromoBannerUtil.prototype.getBannerTextLink = function () {
    return this.getAttrValue("bannerTextLink") || "";
};

PromoBannerUtil.prototype.getBannerCTATitle = function () {
    return this.getAttrValue("bannerCallToActionTitle") || "";
};

PromoBannerUtil.prototype.getBannerImage = function () {
    return this.getAttrValue("bannerImage") || "";
};

PromoBannerUtil.prototype.getBannerCTALinks = function () {
    try {
        if (!empty(this.getAttrValue("bannerCallToActionLinks"))) {
            return require("*/cartridge/scripts/helpers/json").parse(this.attrs.bannerCallToActionLinks).links;
        }
        return [];
    } catch (error) {
        var Logger = require("dw/system/Logger");
        Logger.error(this.getResource("cta.json.error"));
        return [];
    }
};

PromoBannerUtil.prototype.getHtmlContents = function () {
    var htmlContents = [];
    (this.contents || []).forEach(function (content) {
        if (content instanceof Content) {
            content = content.custom.body;
        }
        htmlContents.push(content);
    });
    return htmlContents;
};

//exports
module.exports = function (slotcontent) {
    return new PromoBannerUtil(slotcontent);
};
