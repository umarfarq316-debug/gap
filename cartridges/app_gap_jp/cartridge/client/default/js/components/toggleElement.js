"use strict";

module.exports = {
    /**
     * Toggles elements to show/hide etc
     * @param {object} selectElement - select class
     * @param {object} targetElement - select element to toggle in selected class
     * @param {object} action - action to show/hide etc
     * @param {Object} event - event
     */
    toggleElement: function (event, action, selectElement, targetElement) {

        $("body").on(event, selectElement, function (e) {
            e.preventDefault();

            $(targetElement).modal(action);
        });

    }
};
