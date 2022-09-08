"use strict";

// API Includes
var Resource = require("dw/web/Resource");

module.exports = {
    UPDATE_PROFILE_MANDATORY_FIELDS: {
        FIRST_NAME: {
            name: "firstname",
            validationError: Resource.msg("edit.profile.firstname.invalid", "account", null)
        },
        LAST_NAME: {
            name: "lastname",
            validationError: Resource.msg("edit.profile.lastname.invalid", "account", null)
        },
        EMAIL_INVALID: {
            name: "email",
            validationError: Resource.msg("edit.profile.email.invalid", "account", null)
        },
        EMAIL_EXISTS: {
            name: "email",
            validationError: Resource.msg("edit.profile.email.already.exists", "account", null)
        }
    }
};
