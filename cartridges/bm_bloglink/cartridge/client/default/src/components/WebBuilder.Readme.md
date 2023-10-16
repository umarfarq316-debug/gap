### Listener for command
`editor.on('run:export-template', () => console.log('After the command run'));`

### Programmatically run command
```
const commands = editor.Commands;
commands.run('export-template');
```

### Get components to be saved on BD
`JSON.stringify(editor.getComponents());`

### Implement custom block via API (Do NOT use)
```
editor.DomComponents.addType('test-component', {
    model: {
        defaults: {
            testprop: '12345'
        },
        init() {
            console.log('Local hook: model.init', this.attributes.testprop);
            fetch(this.attributes.url)
                .then(response => response.json())
                .then(commits => {
                    this.set('testprop', 'Test');
                    console.log(this.attributes.testprop);
                });
            this.listenTo(this, 'change:testprop', this.handlePropChange);
            // Here we can listen global hooks with editor.on('...')
        },
        updated(property, value, prevValue) {
            console.log('Local hook: model.updated',
                'property', property, 'value', value, 'prevValue', prevValue);
        },
        removed() {
            console.log('Local hook: model.removed');
        },
        handlePropChange() {
            let prop = this.get('testprop');
            // Here inside view it is getting the old value. of "testprop" i.e '12345' but not
            //the new value
            //which is being fetched from server in the init() of model.
            let comp1 = '<div>' +
                'dfgdgdgdgf' +
                '<span title="foo">' + prop + '</span>' +  '</div>';

                const component = editor.addComponents(comp1);
            return component
        }
    },
    view: {
        init() {
            console.log('Local hook: view.init');
        },
    },
});
```

### A block for the custom component
```
editor.BlockManager.add('quote-component', {
    label: 'Quote Component',
    media: `<svg viewBox="0 0 24 24">
        <path fill="currentColor" d="M14,17H17L19,13V7H13V13H16M6,17H9L11,13V7H5V13H8L6,17Z" />
    </svg>`,
    content: `<blockquote class="osf-bl-quote" data-gjs-droppable=".osf-bl-quote" data-gjs-name='Quote'>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore ipsum dolor sit</blockquote>
    <style>
        .osf-bl-quote {font-size: 60px; font-weight: bold; text-align: center;}
    </style>
    `,
    editable: true,
    draggable: true,
    stylable: true,
    category: Resource.msg('categoryExtra', 'visualBuilder', null),
    selectable: true,
    class: '',
    attributes: {
        class: '',
        id: ''
    }
});
```
