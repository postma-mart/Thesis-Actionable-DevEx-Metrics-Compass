// ─── App initialization ───────────────────────────────────────────────────────

window.mockCohortData = [];

anychart.onDocumentReady(function() {
    loadClickedMetricsFromLocalStorage();

    Promise.all([
        fetch("data/data.json").then(response => response.json()),
        fetch("data/source_ids.json").then(response => response.json()),
        fetch("data/mock_cohort_data.json")
            .then(response => {
                if (!response.ok) throw new Error(`Mock cohort data request failed: ${response.status}`);
                return response.json();
            })
            .catch(error => {
                console.warn("Mock cohort data unavailable; benchmark badges will be hidden.", error);
                return [];
            })
    ]).then(([data, urls, mockCohortData]) => {
        window.mockCohortData = Array.isArray(mockCohortData) ? mockCohortData : [];
        SOURCE_URL_MAPPING = urls.reduce((acc, current) => {
            acc[current.ref_number] = current;
            return acc;
        }, {});

        originalData = data.map(item => {
            if (item.name) item.name = toTitleCase(item.name);
            if (item.company) { item.company = transformSources(item.company, 'company'); }
            if (item.research) { item.research = transformSources(item.research, 'research'); }
            return item;
        });

        originalData.forEach(m => {
            if (m.related_metrics && m.related_metrics !== '-') {
                m.resolvedRelated = m.related_metrics.split(';')
                    .map(s => parseInt(s.trim(), 10))
                    .map(id => originalData.find(r => r.id === id && r.description !== undefined))
                    .filter(Boolean);
            } else {
                m.resolvedRelated = [];
            }
        });

        const navigationEntry = performance.getEntriesByType('navigation')[0];
        const isReload = navigationEntry && navigationEntry.type === 'reload';
        const roleFromUrl = new URLSearchParams(window.location.search).get('role');
        const savedRole = localStorage.getItem('currentRole');
        const roleForReload = Object.values(ROLE).includes(roleFromUrl) ? roleFromUrl : savedRole;
        const restartNewcomerWizard = isReload && roleForReload === ROLE.NEWCOMER;

        const restored = restoreStateFromUrl();
        // Capture before filterData() — it replaceState()s the URL out from under us.
        const entryInfo = getUrlEntry();

        if (restartNewcomerWizard) {
            modeChosen = false;
            resetRoadmapState();
            clearShortlistDependentSavedComparisons();
            myOverlay.style.display = 'none';
            showExploreStartView();
        }

        if (restored.hadUrlState) {
            // A shared link without a role still needs the role-selection wizard.
            // Explicitly role-scoped links and returning users can open directly.
            if (currentRole) {
                myOverlay.style.display = 'none';
                if (currentRole === ROLE.NEWCOMER) {
                    modeChosen = false;
                    showContextProfilingScreen();
                } else {
                    modeChosen = true;
                    hideExploreStartView();
                }
            }
        }

        filterData();
        updateStepBar();
        updateColorLegend('categorization');

        // Run after filterData(), not before: filterData() re-shows the "Clear
        // all filters" chart button whenever active filters narrow the result
        // set, which would undo switchToStep()'s own explore-only-chrome hide
        // if switchToStep ran first — so switchToStep must be the last word on
        // step-specific visibility.
        if (currentRole === ROLE.NEWCOMER) {
            myOverlay.style.display = 'none';
            if (hasCompletedContextProfile()) {
                renderContextRanking();
                restoreShortlistFromUrl();
                modeChosen = true;
                applyRoleFilterLayout(currentRole);
                hideExploreStartView();
                switchToStep(STEP.EXPLORE);
            } else if (!contextProfilingStarted) {
                startContextProfiling();
            }
        } else if (!restartNewcomerWizard && restored.step && restored.step !== STEP.EXPLORE) {
            switchToStep(restored.step);
        }

        if (currentRole && currentRole !== ROLE.NEWCOMER) {
            restoreShortlistFromUrl();
        }
        if (typeof reconcileRoadmapShortlist === 'function') reconcileRoadmapShortlist();
        restoreMetricPopupFromUrl();

        logEvent(TELEMETRY.PAGE_LOAD, { totalMetrics: originalData.filter(m => m.type).length, shortlistCount: clickedMetrics.length, hasShortlist: clickedMetrics.length > 0, viewport: window.innerWidth < 768 ? 'mobile' : 'desktop', entry: entryInfo.entry, fromSeo: entryInfo.fromSeo, seoPage: entryInfo.seoPage });

        window.dispatchEvent(new CustomEvent('compass:data-loaded', {
            detail: originalData
        }));
    })
    .catch(error => {
        console.error("Error loading JSON data:", error);
    });
});
