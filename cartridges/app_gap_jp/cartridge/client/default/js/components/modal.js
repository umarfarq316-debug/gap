"use strict";

module.exports = {
    addContainer: function (options) {
        var staticBackdrop = options.doNotCloseOnOverlayClick
            ? "data-bs-backdrop='static' data-bs-keyboard='false' tabindex='-1' aria-hidden='true'" : "";

        if ($("#" + options.id).length === 0) {
            var htmlString = "<!-- Modal-->" +
            "<div class='modal modal-popup fade "+ options.id +"' id='"+ options.id +"' aria-modal='true'" + staticBackdrop + "role='dialog'>" +
            "   <div class='modal-dialog'>" +
            "       <div class='modal-content'>" +
            "           <div class='modal-header'>" +
            "               <h4 class='modal-title'>" + (options.title || "") + "</h4>" +
            "               <i class='svg-icon svg-bg-icon-close' data-bs-dismiss='modal' aria-label='Close'></i>" +
            "           </div>" +
            "           <div class='modal-body'></div>" +
            "           <div class='modal-footer'></div>" +
            "       </div>" +
            "   </div>" +
            "</div>";
            $("body").append(htmlString);
        }
    },
    open: function (options) {
        if (options) {
            options.id = options.id ? options.id : "modal-"+ Math.floor(Math.random() * 100);
            this.addContainer(options);

            if (options.url) {
                return this.openUrl(options);
            }

            if (options.content) {
                $("#" + options.id).find(".modal-body").html(options.content);
                $("#" + options.id).modal("show");
                $(document).trigger("modal:shown", [options.id]);
            }
        }
    },
    openUrl: function (options) {
        $.ajax({
            url: options.url,
            dataType: "json",
            success: function (response) {
                if (response && response != null && response.markup != null) {
                    $("#" + options.id).find(".modal-body").html(response.markup);
                    $("#" + options.id).modal("show");
                    $(document).trigger("modal:shown", [options.id]);
                }
            },
            error: function () {
                $("#" + options.id).remove();
            }
        });
    }
};
