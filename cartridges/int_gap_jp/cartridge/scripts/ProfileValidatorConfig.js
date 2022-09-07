"use strict";

// API Includes
var Resource = require("dw/web/Resource");

module.exports = {
    UPDATE_PROFILE_MANDATORY_FIELDS: {
        FIRST_NAME: {
            name: "firstName",
            validationError: Resource.msg("edit.profile.firstname.invalid", "account", null)
        },
        LAST_NAME: {
            name: "lastName",
            validationError: Resource.msg("edit.profile.lastname.invalid", "account", null)
        },
        EMAIL: {
            name: "email",
            validationError: Resource.msg("edit.profile.email.invalid", "account", null)
        }
    }
};
