;(function($, window, undefined) {
    let tTimer;

    $('.toast').toast({ autohide: false });

    $(document).on('shown.bs.toast', '.toast', function () {
        let $toast = $(this);
        clearTimeout(tTimer);
        tTimer = setTimeout(function () {
            $toast.toast('hide');
        }, 3000);
    });

})(jQuery, window);
