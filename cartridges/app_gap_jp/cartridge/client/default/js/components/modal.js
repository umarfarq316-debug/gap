"use strict";

module.exports = {
    addContainer: function (id) {
        if ($("#" + id).length === 0) {
            var htmlString = "<!-- Modal-->" +
            "<div class='modal modal-popup "+ id +"' id='"+ id +"' aria-modal='true' role='dialog'>" +
            "   <div class='modal-dialog'>" +
            "       <div class='modal-content'>" +
            "           <div class='modal-header'>" +
            "               <button type='button' class='close pull-right' data-bs-dismiss='modal'>" +
            "                   <i class='svg-icon svg-bg-icon-close'></i>" +
            "               </button>" +
            "           </div>" +
            "           <div class='modal-body'></div>" +
            "       </div>" +
            "   </div>" +
            "</div>";
            $("body").append(htmlString);
        }
    },
    open: function (options) {
        if (options) {
            options.id = options.id ? options.id : "modal-"+ Math.floor(Math.random() * 100);
            this.addContainer(options.id);

            if (options.url) {
                return this.openUrl(options);
            }

            if (options.content) {
                $("#" + options.id).find(".modal-body").html(options.content);
                $("#" + options.id).modal("show");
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
                }
            },
            error: function () {
                $("#" + options.id).remove();
            }
        });
    }
};
