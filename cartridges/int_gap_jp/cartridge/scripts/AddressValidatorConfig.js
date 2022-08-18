"use strict";

// API Includes
var Resource = require("dw/web/Resource");

module.exports = {
    ADDRESS_FORM_TYPE: {
        SHIPPING: "SHIPPING",
        BILLING: "BILLING",
        CUSTOMER: "CUSTOMER",
        ALL: "ALL"
    },
    ADDRESS_FORM_FIELDS: {
        ADDRESS1: "address1",
        ADDRESS2: "address2",
        CITY: "city",
        POSTAL: "postalCode",
        STREET: "street",
        STATE: "states.stateCode",
        COUNTRY: "country",
        PHONE: "phone",
        COMPANY: "company",
        FIRST_NAME: "firstName",
        LAST_NAME: "lastName"
    },
    AVS_MANDATORY_FIELDS: {
        ADDRESS1: {
            name: "address1",
            validationError: Resource.msg("error.address.address1.invalid", "avs", null)
        },
        CITY: {
            name: "city",
            validationError: Resource.msg("error.address.city.invalid", "avs", null)
        },
        POSTAL: {
            name: "postalCode",
            validationError: Resource.msg("error.address.zip.invalid", "avs", null)
        },
        STATE: {
            name: "states.stateCode",
            validationError: Resource.msg("error.address.state.invalid", "avs", null)
        }
    },
    AVS_MATCH_ACCURACY: {
        APPROXIMATE_MATCH_FOUND: "APPROXIMATE_MATCH_FOUND",
        ADDRESS_LINE_SUGGESTIONS_FOUND: "ADDRESS_LINE_SUGGESTIONS_FOUND",
        LAST_LINE_SUGGESTIONS_FOUND: "LAST_LINE_SUGGESTIONS_FOUND",
        MATCH_FOUND: "MATCH_FOUND",
        NO_MATCH_FOUND: "NO_MATCH_FOUND"
    },
    AVS_COUNTRY_CODE: {
        JAPAN: "JP"
    },
    AVS_ADDRESS_TYPE: {
        HOME: "HOME"
    },
    SAVE_ADDRESS_MANDATORY_FIELDS: {
        ADDRESS1: {
            name: "address1",
            validationError: Resource.msg("error.address.address1.invalid", "avs", null)
        },
        CITY: {
            name: "city",
            validationError: Resource.msg("error.address.city.invalid", "avs", null)
        },
        FIRST_NAME: {
            name: "firstName",
            validationError: Resource.msg("error.address.firstname.invalid", "avs", null)
        },
        LAST_NAME: {
            name: "lastName",
            validationError: Resource.msg("error.address.lastname.invalid", "avs", null)
        },
        PHONE: {
            name: "phone",
            validationError: Resource.msg("error.address.phone.invalid", "avs", null)
        },
        POSTAL: {
            name: "postalCode",
            validationError: Resource.msg("error.address.zip.invalid", "avs", null)
        },
        STATE: {
            name: "states.stateCode",
            validationError: Resource.msg("error.address.state.invalid", "avs", null)
        }
    },
    ADDRESS_SERVICE_ERROR_TYPES: {
        NO_ADDRESS_FOUND: "NO_ADDRESS_FOUND",
        NOT_AUTHORIZED: "NOT_AUTHORIZED",
        SERVICE_ERROR: "SERVICE_ERROR"
    }
};
