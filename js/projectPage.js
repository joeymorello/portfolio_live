if (!document.querySelector('.home_btn')) {
    document.body.insertAdjacentHTML(
        'afterbegin',
        '<a class="home_btn" href="/" aria-label="Back to portfolio index"><span class="home_btn__idle" aria-hidden="true">X</span><span class="home_btn__hover" aria-hidden="true">:(</span></a>'
    );
}
