;(function($, window, undefined) {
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

    let $grid = $("#xtmJobConfig").bootgrid({
        ajax: true,
        url: DATA_URL.data,
        formatters: {
            "commands": function(column, row) {
                return `
                    <button type="button"
                        class="btn btn-sm btn-outline-dark mr-1 command command-enable ld-over"
                        data-action="enable"
                        data-row-id="${row.id}"
                        data-row-enabled="${row.enabled}"
                        >
                        <i class="fa fa-ban"></i>
                        <div class="ld ld-ring ld-spin"></div>
                    </button>

                    <button type="button"
                        class="btn btn-sm btn-outline-dark mr-1 command command-edit ld-over"
                        data-action="edit"
                        data-row-id="${row.id}"
                        >
                        <i class="fa fa-edit"></i>
                        <div class="ld ld-ring ld-spin"></div>
                    </button>

                    <button type="button"
                        class="btn btn-sm btn-outline-danger command command-delete ld-over"
                        data-action="delete"
                        data-row-id="${row.id}"
                        data-row-name=""
                        >
                        <i class="fa fa-trash-o"></i>
                        <div class="ld ld-ring ld-spin"></div>
                    </button>
                `;
            },
            "enabled": function(col, row) {
                return row.enabled
                    ? `<span class="text-success">Yes</span>`
                    : `<span class="text-danger">No</span>`;
            },
        },
    }).on("loaded.rs.jquery.bootgrid", function() {
        /* Executes after data is loaded and rendered */

        // DELETE
        $grid.find(".command-delete").on("click", function(e) {
            $('#modalConfirm').modal('show', $(this));
        });

        // EDIT
        $grid.find(".command-edit").on("click", function(e) {
            let $btn = $(this);
            $btn.addClass('running');
            $('#configType').val('');
            $('.date-picker-container').remove($('#datetimepicker'));
            $('.date-picker-container').html('<input id="datetimepicker" width="200" placeholder="yyyy-mm-dd hh:mm" />');

            fetch(DATA_URL.get + '?id=' + $(this).data('row-id'))
                .then(res => res.json())
                .then(status)
                .then(res => {
                    $('#configID').val(res.id).attr('disabled', 'disabled');
                    $('#sourceLanguage').val(res.sourceLang);

                    $('#targetLanguages').bsMultiSelect('Dispose');
                    $('#targetLanguages').val(res.targetLang);
                    $('#targetLanguages').bsMultiSelect();

                    var dueDate = '';
                    if (res.dueDate) {
                        dueDate = moment.parseZone(res.dueDate).format('YYYY-MM-DD HH:mm');
                    }

                    $('#xtmTemplate').val(res.template);
                    $('#xtmCustomerId').val(res.customerId);
                    $('#categories').val(res.categories);
                    $('#configType').val(res.configType);
                    $('#enabled').prop('checked', res.enabled);
                    $('#includeVariations').prop('checked', res.includeVariations);
                    $('#enableAutoTranslate').prop('checked', res.enableAutoTranslate);
                    
                    $('#modalAddNew').modal('show', $(this));
                    $('#datetimepicker').val(dueDate);
                    $btn.removeClass('running');
                })
                .catch(err => {
                    $btn.removeClass('running');
                    handleError(err);
                });
        });

        // ENABLE
        $grid.find(".command-enable").on("click", function(e) {
            let $btn = $(this);

            e.preventDefault();
            e.stopPropagation();
            $btn.addClass('running');
            toggleEnabled($btn.data('row-id'), !$btn.data('row-enabled'))
                .then(() => { $btn.removeClass('running'); });
        });
    });

    if ($grid.length === 0) {
        return;
    }

    function toggleEnabled(id, state) {
        return fetch(DATA_URL.enable, {
            headers: { "Content-Type": "application/json; charset=utf-8" },
            method: 'POST',
            body: JSON.stringify({
                id: id,
                action: state
            })
        })
        .then(res => res.json())
        .then(status)
        .then(res => {
            $grid.bootgrid('reload');
        })
        .catch(handleError);
    }

    $(document).on('click', '#addNew', function(e) {
        $('.date-picker-container').remove($('#datetimepicker'));
        $('.date-picker-container').html('<input id="datetimepicker" width="200" placeholder="YYYY-MM-DD HH:mm" />');
        $('#datetimepicker').datetimepicker({
            uiLibrary: 'bootstrap4',
            format: 'yyyy-mm-dd HH:mm',
            footer: true,
            showTimezone: true,
            value: moment().hours(16).minutes(30).seconds(0).format('YYYY-MM-DD HH:mm'),
            datepicker: {
                minDate: new Date()
            }
        });
    });

    $(document).on('click', '#btnAddConfig', function(e) {
        var $btn = $(this);
        var id = $btn.data('rowId');
        var rawDateTime = $('#datetimepicker').val();
        var dueDate = '';
        if (rawDateTime.length !== 0) {
        	var dateTime = moment.utc(rawDateTime).toISOString();
        	var offset = moment(rawDateTime).isDST() ? '-07:00' : '-08:00';
            dueDate = dateTime.replace('Z', offset);            
        }

        let data = {
            id: id ? id : $('#configID').val(),
            sourceLanguage: $('#sourceLanguage').val(),
            targetLanguages: $('#targetLanguages').val(),
            xtmTemplate: $('#xtmTemplate').val(),
            categories: $('#categories').val(),
            customerId: $('#xtmCustomerId').val(),
            enabled: $('#enabled').is(':checked'),
            includeVariations: $('#includeVariations').is(':checked'),
            enableAutoTranslate: $('#enableAutoTranslate').is(':checked'),
            configType: $('#configType').val() ? $('#configType').val() : '',
            dueDate: dueDate
        };
        let url = id ? DATA_URL.update : DATA_URL.create;

        $btn.addClass('running');

        fetch(url, {
            method: 'POST',
            body: JSON.stringify(data),
        })
        .then(res => res.json())
        .then(status)
        .then(res => {
            $grid.bootgrid('reload');
            $('#toastSuccess').toast('show')
                .find('.toast-title')
                .html(`${id ? 'Update' : 'Create'} success`)
                .end()
                .find('.toast-body')
                .html(`${id ? id : data.id}`);
            $('#modalAddNew').modal('hide');
            $btn.removeClass('running');
        })
        .catch(err => {
            $btn.removeClass('running');
            handleError(err);
        });
    });

    function buildTemplateOptions(array, type = "Global" ? "Global" : xtmCustomerName, defaultTemplate) {
        for (var i = 0; i < array.length; i++) {
            var template = array[i];
            var selected = defaultTemplate == template.id ? 'selected ' : ' ';
            var className = type === "Global" ? "global-templates" : "local-templates";
            if (i === 0) {
                $('#xtmTemplate').append('<optgroup label="'+ type +'" class="'+ className +'"></optgroup>');
            }

            $('.'+ className +'').append('<option '+ selected +'value =' + template.id +'>'+template.name+'</option>');
        }
    }

    function checkTemplateResponse(localTemplates, globalTemplates, defaultTemplate, xtmCustomerName) {
        if (globalTemplates) {
            buildTemplateOptions(globalTemplates, 'Global', defaultTemplate);
        }
        if (localTemplates) {
            buildTemplateOptions(localTemplates, xtmCustomerName, defaultTemplate);
            if (localTemplates.length === 0) {
                $('.local-templates').toggle();
            }
        }
    }

    // Bind to modal opening to set necessary data properties to be used to make request
    $(document).on('show.bs.modal', '#modalAddNew', function(e) {
        var data = $(e.relatedTarget).data();
        var url = $('#xtmCustomerId').attr('actionUrl');
        var customerId = $('#xtmCustomerId').val();
        var $selectedCustomerId = $('.local-templates');
        $('.date-picker-container').remove($('#datetimepicker'));
        $('.date-picker-container').html('<input id="datetimepicker" width="200" placeholder="yyyy-mm-dd hh:mm" />');
        
        $('.global-templates').remove();
        $('.local-templates').remove();
        $selectedCustomerId.removeClass('d-none');
        $selectedCustomerId.attr('label', $("#xtmCustomerId option:selected").text());

        $('.modal-title', this).html(data.rowId ? 'Update Existing Configuration' : 'Add New Configuration');
        $('.btn-ok', this).data({
            rowId: data.rowId
        });

        var today = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

        $('#datetimepicker').datetimepicker({
            uiLibrary: 'bootstrap4',
            format: 'yyyy-mm-dd HH:MM',
            footer: true,
            showTimezone: true,
            datepicker: {
                minDate: today
            }
        });

        if (!data.rowId) {
            $('#configID').val('').removeAttr('disabled');
            $('#sourceLanguage').val('');
            $('#targetLanguages').bsMultiSelect('Dispose');
            $('#targetLanguages').val([]);
            $('#targetLanguages').bsMultiSelect();
            $('#categories').val('');
            $('#enabled').prop('checked', true);
            $('#includeVariations').prop('checked', true);
            $('#enableAutoTranslate').prop('checked', true);
        }

        $.ajax({
            url: url,
            type: 'post',
            data: {
                    id: customerId,
                    xtmCustomerName: $('#xtmCustomerId').children("option:selected").text()
                },
                success: function(data) {
                    var localTemplates = data.requestedTemplates?  JSON.parse(data.requestedTemplates.response) : null;
                    var globalTemplates = data.globalTemplates ? JSON.parse(data.globalTemplates.response) : null;
                    var defaultTemplate = data.requestedTemplates ? data.requestedTemplates.defaultTemplate : null;
                    
                    checkTemplateResponse(localTemplates, globalTemplates, defaultTemplate, data.xtmCustomerName);
            }
        });

        
    });

    // hide datetimepicker if modal is closed 
    $(document).on('hide.bs.modal', '#modalAddNew', function(e) {
        $('#datetimepicker').datetimepicker().close();
    });

    $('#xtmCustomerId').on('change', function() {
        let url = $(this).attr('actionUrl');
        var customerId = $("#xtmCustomerId option:selected").val();
        var $selectedCustomerId = $('.local-templates');
        $selectedCustomerId.removeClass('d-none');
        $selectedCustomerId.attr('label', $("#xtmCustomerId option:selected").text());
        $selectedCustomerId.remove();
        $('.global-templates').remove();

        $.ajax({
            url: url,
            type: 'post',
            data: {
                id: customerId,
                xtmCustomerName: $(this).children("option:selected").text()
            },
            success: function(data) {
                var localTemplates = data.requestedTemplates?  JSON.parse(data.requestedTemplates.response) : null;
                var globalTemplates = data.globalTemplates ? JSON.parse(data.globalTemplates.response) : null;
                var defaultTemplate = data.requestedTemplates ? data.requestedTemplates.defaultTemplate : null;
                
                checkTemplateResponse(localTemplates, globalTemplates, defaultTemplate, data.xtmCustomerName);
            }
        });
    });

    $('.search-type').text('Job Configurations');
    $('#targetLanguages').bsMultiSelect();
})(jQuery, window);
