;(function($, window, undefined) {
    if (typeof GRID_ID === 'undefined') {
        return;
    }

    let $grid = $('#' + GRID_ID);
    let $btn;

    const handleError = (error) => {
        const errMsg = error || 'An error has occurred.';
        $('#toastError')
            .toast('show')
            .find('.toast-body')
            .html(errMsg);
    };

    const status = (response) => {
        if (response.status === 'success' || response.success) {
            return Promise.resolve(response);
        } else {
            return Promise.reject(new Error(response.errMsg));
        }
    };

    $('#modalConfirm').on('click', '.btn-ok', function(e) {
      let $modal = $(e.delegateTarget);
      let id = $(this).data('rowId');
      let name = $(this).data('rowName');
      var action = $(this).data('action');
      var url = DATA_URL[action];

      let actionName = action.charAt(0).toUpperCase() + action.slice(1);

      $btn.addClass('running');
      $modal.modal('hide');
      fetch(url, {
          headers: { "Content-Type": "application/json; charset=utf-8" },
          method: 'POST',
          body: JSON.stringify({
              id: id
          })
      })
      .then(res => res.json())
      .then(status)
      .then(res => {
          $btn.removeClass('running');
          $grid.bootgrid('reload');
          $('#toastSuccess').toast('show')
            .find('.toast-title')
            .html(`${actionName} success`)
            .end()
            .find('.toast-body')
            .html(`(${id}) ${name}`);
      })
      .catch(err => {
          $btn.removeClass('running');
          handleError(err);
      });
    });

    // Bind to modal opening to set necessary data properties to be used to make request
    $(document).on('show.bs.modal', '#modalConfirm', function(e) {
      let data;
      $btn = $(e.relatedTarget)
      data = $btn.data();

      $('.modal-title', this).html(`Confirm <b>${data.action}</b>`);
      $('.confirm-body', this).html(`Are you sure you want to ${data.action} <b>(${data.rowId}) ${data.rowName}</b>?`);
      $('.btn-ok', this).data({
          rowId: data.rowId,
          rowName: data.rowName,
          action: data.action,
      });
    });

})(jQuery, window);
