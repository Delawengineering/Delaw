document.addEventListener('DOMContentLoaded', () => {
    const FALLBACK_IMG = 'public/assets/aistudio/inverter__4__1f0b6220.jpg';

    // DE LAW Engineering Story Highlights
    const stories = [
        { name: 'Workshop Motor', img: 'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg', type: 'image' },
        { name: 'DELAW Solar', img: 'public/assets/aistudio/inverter__20__1a4d1b9b.jpg', type: 'image' },
        { name: 'Control Panel', img: 'public/assets/aistudio/inverter__12__2b892944.jpg', type: 'image' },
        { name: 'Pump Overhaul', img: 'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg', type: 'image' },
        { name: 'Washer Care', img: 'public/assets/aistudio/washing_machine_repair_be9c140c.webp', type: 'image' },
        { name: 'Official Flyer', img: 'public/assets/aistudio/delaw_1e1f39e6.jpg', type: 'image' }
    ];

    const storyBars = document.querySelectorAll('.Kedi-story-bar');
    if (storyBars.length > 0) {
        storyBars.forEach(storyBar => {
            stories.forEach(story => {
                const item = document.createElement('div');
                item.className = 'story-item';
                item.innerHTML = `
                    <div class="story-circle">
                        <img src="${story.img}" alt="${story.name}" onerror="this.src='${FALLBACK_IMG}'">
                    </div>
                    <div class="story-name">${story.name}</div>
                `;
                item.onclick = () => window.openStory(story);
                storyBar.appendChild(item);
            });
        });
    }

    const SUCCESS_ITEMS_PER_PAGE = 16;
    let currentSuccessPage = 1;

    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    function generateEngineeringGallery(count) {
        const pool = [
            { title: 'Copper Stator Rewinding', img: 'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg', likes: 843 },
            { title: 'Hybrid MPPT Inverter Stack', img: 'public/assets/aistudio/inverter__4__1f0b6220.jpg', likes: 512 },
            { title: 'Three-Phase Industrial Motor', img: 'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg', likes: 1204 },
            { title: 'Sango Ota Panel Commissioning', img: 'public/assets/aistudio/inverter__12__2b892944.jpg', likes: 677 },
            { title: 'Rooftop Solar PV Array', img: 'public/assets/aistudio/solar1_45f263de.jpg', likes: 921 },
            { title: 'Surface Water Pump Repair', img: 'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg', likes: 445 },
            { title: 'Washing Machine Drum Overhaul', img: 'public/assets/aistudio/washing_machine_repair_be9c140c.webp', likes: 763 },
            { title: 'Solar Array Installation', img: 'public/assets/aistudio/solar-panel__1__b3df6c50.jpg', likes: 532 },
            { title: 'Distribution Board Rewiring', img: 'public/assets/aistudio/oli-woodman-nUL_PP69IPA-unsplash_4031c358.jpg', likes: 614 },
            { title: 'Electric Motor Bearing Service', img: 'public/assets/aistudio/pumping_machhine__3__e3230a5c.jpg', likes: 487 },
            { title: 'Battery Bank Load Balancing', img: 'public/assets/aistudio/inverter__20__1a4d1b9b.jpg', likes: 1102 },
            { title: 'Ogun State Solar Commissioning', img: 'public/assets/aistudio/solar3_f0c4400a.jpg', likes: 578 },
            { title: 'Home Cooker & Heating Repair', img: 'public/assets/aistudio/zoshua-colah-KGDAMKJZ0G8-unsplash_824d8667.jpg', likes: 892 },
            { title: 'Commercial Inverter Setup', img: 'public/assets/aistudio/inverter__1__9a0427b6.jpg', likes: 756 },
            { title: 'Workshop Diagnostics Bench', img: 'public/assets/aistudio/inverter__11__e72c40cc.jpg', likes: 623 },
            { title: 'Field PV Wiring Inspection', img: 'public/assets/aistudio/solar4_dabd6238.jpg', likes: 492 }
        ];
        const items = [];
        while (items.length < count) {
            items.push(...pool.map(p => ({ ...p })));
        }
        return shuffle(items.slice(0, count));
    }

    const allSuccessItems = generateEngineeringGallery(160);

    function renderSuccessGrid(page) {
        const grid = document.getElementById('success-grid');
        if (!grid) return;

        grid.innerHTML = '';
        const start = (page - 1) * SUCCESS_ITEMS_PER_PAGE;
        const end = start + SUCCESS_ITEMS_PER_PAGE;
        const pageItems = allSuccessItems.slice(start, end);

        pageItems.forEach(item => {
            const div = document.createElement('div');
            div.className = 'grid-item';
            div.innerHTML = `
                <img src="${item.img}" alt="${item.title}" onerror="this.src='${FALLBACK_IMG}'">
                <div class="grid-overlay">
                    <div class="grid-overlay-content">
                        <i class="fas fa-bolt mb-2"></i>
                        <span>${item.title}</span>
                        <div class="grid-stats mt-2">
                            <i class="fas fa-heart text-xs"></i> ${item.likes.toLocaleString()}
                        </div>
                    </div>
                </div>
            `;
            grid.appendChild(div);
        });

        setupSuccessPagination(page);
    }

    function setupSuccessPagination(activePage) {
        const container = document.getElementById('community-pagination');
        if (!container) return;

        container.innerHTML = '';
        const totalPages = Math.ceil(allSuccessItems.length / SUCCESS_ITEMS_PER_PAGE);
        const maxVisible = 5;

        let start = Math.max(1, activePage - 2);
        let end = Math.min(totalPages, start + maxVisible - 1);
        if (end - start < maxVisible - 1) start = Math.max(1, end - maxVisible + 1);

        const prev = document.createElement('button');
        prev.className = `page-btn ${activePage === 1 ? 'disabled' : ''}`;
        prev.innerHTML = '<i class="far fa-chevron-left"></i>';
        prev.onclick = () => { if (activePage > 1) { currentSuccessPage--; renderSuccessGrid(currentSuccessPage); scrollToGrid('success-grid'); } };
        container.appendChild(prev);

        for (let i = start; i <= end; i++) {
            const btn = document.createElement('button');
            btn.className = `page-btn ${i === activePage ? 'active' : ''}`;
            btn.innerText = i;
            btn.onclick = () => { currentSuccessPage = i; renderSuccessGrid(i); scrollToGrid('success-grid'); };
            container.appendChild(btn);
        }

        const next = document.createElement('button');
        next.className = `page-btn ${activePage === totalPages ? 'disabled' : ''}`;
        next.innerHTML = '<i class="far fa-chevron-right"></i>';
        next.onclick = () => { if (activePage < totalPages) { currentSuccessPage++; renderSuccessGrid(currentSuccessPage); scrollToGrid('success-grid'); } };
        container.appendChild(next);
    }

    function scrollToGrid(id) {
        const el = document.getElementById(id);
        if (el) window.scrollTo({ top: el.offsetTop - 120, behavior: 'smooth' });
    }

    renderSuccessGrid(currentSuccessPage);

    const ITEMS_PER_PAGE = 16;
    let currentSocialPage = 1;

    function generateEngineeringPosts(count) {
        const pool = [
            { user: 'Engr. Kunle (Sango Ota)', platform: 'instagram', img: 'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg', comment: 'DE LAW rewound our 5HP factory motor back to peak torque. #DeLawEngineering', rating: 5 },
            { user: 'SolarClient_Lagos', platform: 'twitter', img: 'public/assets/aistudio/inverter__4__1f0b6220.jpg', comment: 'PowerZen 4200W MPPT hybrid solar running smoothly 24/7. Call 08167404788!', rating: 5 },
            { user: 'Ikeja_FactoryOps', platform: 'facebook', img: 'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg', comment: 'Clean three-phase panel wiring and zero overheating since inspection.', rating: 5 },
            { user: 'Mrs. Bamidele (Ekiti)', platform: 'instagram', img: 'public/assets/aistudio/washing_machine_repair_be9c140c.webp', comment: 'Front-load washer drain pump & PCB fixed on the same afternoon!', rating: 5 },
            { user: 'Ogun_Homeowner', platform: 'twitter', img: 'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg', comment: 'Borehole surface pump seal & coil rewinding done right at Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A.', rating: 5 },
            { user: 'Lagos_Bakery', platform: 'facebook', img: 'public/assets/aistudio/zoshua-colah-KGDAMKJZ0G8-unsplash_824d8667.jpg', comment: 'Commercial oven thermostat & generator AVR stabilized our production line.', rating: 5 },
            { user: 'Solar_Ota', platform: 'instagram', img: 'public/assets/aistudio/solar-panel__2__5c6426bd.jpg', comment: 'Clean aluminum mounting rails and neat DC combiner wiring. #DELAWSolar', rating: 5 },
            { user: 'Tunde_Facilities', platform: 'twitter', img: 'public/assets/aistudio/inverter__12__2b892944.jpg', comment: 'Full changeover panel upgrade across our duplex with proper earth rod.', rating: 5 },
            { user: 'Alagbado_Plastics', platform: 'facebook', img: 'public/assets/aistudio/pumping_machhine__3__e3230a5c.jpg', comment: 'Bearing & copper winding service saved us replacing our expensive water pump.', rating: 5 },
            { user: 'AdoEkiti_Solar', platform: 'instagram', img: 'public/assets/aistudio/inverter__20__1a4d1b9b.jpg', comment: 'Battery bank load audit cut generator fuel spend by 80%. Highly recommend DE LAW.', rating: 5 },
            { user: 'Sango_ColdRoom', platform: 'facebook', img: 'public/assets/aistudio/oli-woodman-nUL_PP69IPA-unsplash_4031c358.jpg', comment: 'Emergency compressor starter contactor replacement fixed within 2 hours.', rating: 5 },
            { user: 'HomeCare_Lagos', platform: 'twitter', img: 'public/assets/aistudio/machine_repair_5d592acb.webp', comment: 'Honest fault diagnosis and fair pricing on 08167404788.', rating: 5 }
        ];
        const posts = [];
        while (posts.length < count) {
            posts.push(...pool.map(p => ({ ...p, likes: Math.floor(Math.random() * 240) + 40, comments: Math.floor(Math.random() * 45) + 4 })));
        }
        return shuffle(posts.slice(0, count));
    }

    const allSocialPosts = generateEngineeringPosts(160);

    function renderSocialPosts(page) {
        const postsGrid = document.getElementById('social-posts-grid');
        if (!postsGrid) return;

        postsGrid.innerHTML = '';
        const start = (page - 1) * ITEMS_PER_PAGE;
        const end = start + ITEMS_PER_PAGE;
        const pageItems = allSocialPosts.slice(start, end);

        pageItems.forEach(post => {
            const card = document.createElement('div');
            card.className = 'social-post-card';
            const platformIcon = post.platform === 'instagram' ? 'fab fa-instagram' : (post.platform === 'twitter' ? 'fab fa-twitter' : 'fab fa-facebook');
            const platformColor = post.platform === 'instagram' ? '#e1306c' : (post.platform === 'twitter' ? '#1DA1F2' : '#4267B2');

            let stars = '';
            for (let i = 0; i < 5; i++) {
                stars += `<i class="${i < post.rating ? 'fas' : 'far'} fa-star text-yellow-400 text-xs"></i>`;
            }

            card.innerHTML = `
                <div class="post-card-header">
                    <div class="user-info">
                        <div class="user-avatar-small">${post.user.charAt(0)}</div>
                        <span class="user-name-small">${post.user}</span>
                    </div>
                    <i class="${platformIcon}" style="color: ${platformColor}"></i>
                </div>
                <div class="post-card-img-wrap">
                    <img src="${post.img}" alt="${post.user}" onerror="this.src='${FALLBACK_IMG}'">
                </div>
                <div class="post-card-body">
                    <div class="post-card-rating mb-1">${stars}</div>
                    <p class="post-card-comment">"${post.comment}"</p>
                    <div class="post-card-footer mt-2 ul_li_between">
                        <div class="post-stats">
                            <span><i class="far fa-heart"></i> ${post.likes.toLocaleString()}</span>
                            <span class="ml-2"><i class="far fa-comment"></i> ${post.comments}</span>
                        </div>
                        <div class="post-share-actions">
                            <button onclick="sharePost('${post.user.replace(/'/g, "\\'")}', '${post.comment.replace(/'/g, "\\'")}', 'whatsapp')" class="share-btn whatsapp" title="Share on WhatsApp"><i class="fab fa-whatsapp"></i></button>
                            <button onclick="sharePost('${post.user.replace(/'/g, "\\'")}', '${post.comment.replace(/'/g, "\\'")}', 'facebook')" class="share-btn facebook" title="Share on Facebook"><i class="fab fa-facebook-f"></i></button>
                        </div>
                    </div>
                </div>
            `;
            postsGrid.appendChild(card);
        });

        setupPagination(page);
    }

    function setupPagination(activePage) {
        const paginationContainer = document.getElementById('social-pagination');
        if (!paginationContainer) return;

        paginationContainer.innerHTML = '';
        const totalPages = Math.ceil(allSocialPosts.length / ITEMS_PER_PAGE);
        const maxVisiblePages = 5;

        let startPage = Math.max(1, activePage - 2);
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        const prevBtn = document.createElement('button');
        prevBtn.className = `page-btn ${activePage === 1 ? 'disabled' : ''}`;
        prevBtn.innerHTML = '<i class="far fa-chevron-left"></i>';
        prevBtn.onclick = () => { if (activePage > 1) { currentSocialPage--; renderSocialPosts(currentSocialPage); window.scrollTo({ top: document.getElementById('social-posts-grid').offsetTop - 100, behavior: 'smooth' }); } };
        paginationContainer.appendChild(prevBtn);

        for (let i = startPage; i <= endPage; i++) {
            const btn = document.createElement('button');
            btn.className = `page-btn ${i === activePage ? 'active' : ''}`;
            btn.innerText = i;
            btn.onclick = () => {
                currentSocialPage = i;
                renderSocialPosts(i);
                window.scrollTo({ top: document.getElementById('social-posts-grid').offsetTop - 100, behavior: 'smooth' });
            };
            paginationContainer.appendChild(btn);
        }

        const nextBtn = document.createElement('button');
        nextBtn.className = `page-btn ${activePage === totalPages ? 'disabled' : ''}`;
        nextBtn.innerHTML = '<i class="far fa-chevron-right"></i>';
        nextBtn.onclick = () => { if (activePage < totalPages) { currentSocialPage++; renderSocialPosts(currentSocialPage); window.scrollTo({ top: document.getElementById('social-posts-grid').offsetTop - 100, behavior: 'smooth' }); } };
        paginationContainer.appendChild(nextBtn);
    }

    renderSocialPosts(currentSocialPage);

    // Safe Global Sharing Function (no window.open)
    window.sharePost = (user, comment, platform) => {
        const origin = (window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file'))
            ? window.location.origin
            : 'https://delawengineering.netlify.app';
        const baseUrl = origin + '/home-3.html';
        const text = encodeURIComponent(`Verified project feedback for DE LAW Electrical & Rewinding Engineering Services (08167404788) — ${user}: "${comment}"`);
        let shareUrl = '';

        switch (platform) {
            case 'whatsapp':
                shareUrl = `https://api.whatsapp.com/send?text=${text}%20${encodeURIComponent(baseUrl)}`;
                break;
            case 'facebook':
                shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(baseUrl)}`;
                break;
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(baseUrl)}`;
                break;
        }

        if (shareUrl) {
            const a = document.createElement('a');
            a.href = shareUrl;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            document.body.appendChild(a);
            a.click();
            a.remove();
        }
    };

    const modal = document.getElementById('story-modal');
    const modalContent = document.getElementById('modal-media-content');

    window.openStory = (story) => {
        if (!modal || !modalContent) return;
        modal.classList.add('active');
        if (story.type === 'image') {
            modalContent.innerHTML = `<img src="${story.img}" alt="${story.name}" onerror="this.src='${FALLBACK_IMG}'">`;
        } else {
            modalContent.innerHTML = `<video src="${story.video}" autoplay controls></video>`;
        }
    };

    window.closeStory = () => {
        if (!modal || !modalContent) return;
        modal.classList.remove('active');
        modalContent.innerHTML = '';
    };
});
