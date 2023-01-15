"use strict";

/**
 * @namespace ContactUs
 */

var server = require("server");

server.extend(module.superModule);

/**
 * ContactUs-Landing : This endpoint is called to load contact us landing page
 * @name Base/ContactUs-Landing
 * @function
 * @memberof ContactUs
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.append("Landing", function (req, res, next) {
    var BreadcrumbHelper = require("*/cartridge/scripts/helpers/breadcrumb");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var ContentMgr = require("dw/content/ContentMgr");
    var URLUtils = require("dw/web/URLUtils");
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "contactus.landing");

    var viewData = res.getViewData();
    var contactUsContentAssetID = BrandHelper.getContentId("contact-us");
    var contactUsContentAsset = ContentMgr.getContent(contactUsContentAssetID);

    viewData.contactUsConfig = !empty(contactUsContentAsset) ? require("*/cartridge/scripts/helpers/json").parse(contactUsContentAsset.custom.body) : {};
    viewData.breadcrumbs = BreadcrumbHelper.getContactUsBreadcrumbs().reverse();
    viewData.homeUrl = URLUtils.url("Home-Show").toString();

    res.setViewData(viewData);

    return next();
});

/**
 * ContactUs-Subscribe : This endpoint is called to submit the shopper's contact information
 * @name Base/ContactUs-Subscribe
 * @function
 * @memberof ContactUs
 * @param {middleware} - server.middleware.https
 * @param {httpparameter} - contactFirstName - First Name of the shopper
 * @param {httpparameter} - contactLastName - Last Name of the shopper
 * @param {httpparameter} - contactEmail - Email of the shopper
 * @param {httpparameter} - contactTopic - ID of the "Contact Us" topic
 * @param {httpparameter} - contactComment - Comments entered by the shopper
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace("Subscribe", server.middleware.https, function (req, res, next) {
    var Resource = require("dw/web/Resource");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
    var emailHelper = require("*/cartridge/scripts/helpers/emailHelpers");
    var contactUsConfigurations = preferences.getBrandValueFromJson("contactUsConfigs");

    var myForm = req.form;
    var isValidEmailid = emailHelper.validateEmail(myForm.contactEmail);
    if (isValidEmailid) {
        var object = require("*/cartridge/scripts/util/object");
        var emailHelpers = require("*/cartridge/scripts/helpers/emailHelpers");
        var emailObj = {
            subject: Resource.msgf("subject.contactus.email", "contactUs", null, myForm.contactTopic, myForm["brand-radio"]) || "Contact us : Inquiry email"
        };

        var contactDetails = [myForm.contactFirstName, myForm.contactFirstNameKANA, myForm.contactEmail, myForm["brand-radio"], myForm.contactTopic, myForm.contactComment];
        hooksHelper("app.contactUs.subscribe", "subscribe", contactDetails, function () {});

        //Email for customer
        emailHelpers.sendEmail(
            object.extend(emailObj, {to: myForm.contactEmail, from: contactUsConfigurations.noreply_email}),
            "contactUs/mail/contactUsMail",
            myForm
        );
        //Email for Gap NGCC
        emailHelpers.sendEmail(
            object.extend(emailObj, {to: contactUsConfigurations.contactus_email, from: myForm.contactEmail}),
            "contactUs/mail/contactUsMail",
            myForm
        );
        res.json({
            success: true,
            msg: Resource.msg("subscribe.to.contact.us.success", "contactUs", null)
        });
    } else {
        res.json({
            error: true,
            msg: Resource.msg("subscribe.to.contact.us.email.invalid", "contactUs", null)
        });
    }

    next();
});

module.exports = server.exports();
