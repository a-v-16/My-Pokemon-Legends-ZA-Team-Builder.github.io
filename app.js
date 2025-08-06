document.addEventListener('DOMContentLoaded', () => {
    const pokemonListContainer = document.getElementById('pokemon-list');
    const teamSlotsContainer = document.getElementById('team-slots');
    const typeCoverageContainer = document.getElementById('type-coverage');
    const resistancesContainer = document.getElementById('resistances');
    const immunitiesContainer = document.getElementById('immunities');
    const weaknessesContainer = document.getElementById('weaknesses');

    const team = new Array(6).fill(null);
    const typeColors = {
        normal: '#A8A77A', fire: '#EE8130', water: '#6390F0', electric: '#F7D02C',
        grass: '#7AC74C', ice: '#96D9D6', fighting: '#C22E28', poison: '#A33EA1',
        ground: '#E2BF65', flying: '#A98FF3', psychic: '#F95587', bug: '#A6B91A',
        rock: '#B6A136', ghost: '#735797', dragon: '#6F35FC', dark: '#705746',
        steel: '#B7B7CE', fairy: '#D685AD'
    };

    const fetchPokemonData = async (pokemonName) => {
        try {
            let apiPokemonName = pokemonName.toLowerCase();
            if (apiPokemonName === 'zygarde') {
                apiPokemonName = 'zygarde-50';
            }
            const pokemonResponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${apiPokemonName}`);
            if (!pokemonResponse.ok) throw new Error(`Could not fetch data for ${pokemonName}`);
            const pokemonData = await pokemonResponse.json();

            const speciesResponse = await fetch(pokemonData.species.url);
            if (!speciesResponse.ok) throw new Error(`Could not fetch species data for ${pokemonName}`);
            const speciesData = await speciesResponse.json();

            const generationUrl = speciesData.generation.url;
            const generationResponse = await fetch(generationUrl);
            if (!generationResponse.ok) throw new Error(`Could not fetch generation data for ${pokemonName}`);
            const generationData = await generationResponse.json();

            pokemonData.generation = generationData.main_region.name;

            const typesData = await Promise.all(pokemonData.types.map(async (typeInfo) => {
                const typeResponse = await fetch(typeInfo.type.url);
                if (!typeResponse.ok) throw new Error(`Could not fetch type data for ${typeInfo.type.name}`);
                return await typeResponse.json();
            }));

            pokemonData.fullTypes = typesData;
            return pokemonData;
        } catch (error) {
            console.error(error);
            return null;
        }
    };

    const displayPokemon = async () => {
        for (const pokemonName of availablePokemon) {
            const pokemonData = await fetchPokemonData(pokemonName);
            if (pokemonData) {
                const pokemonCard = createPokemonCard(pokemonData);
                pokemonListContainer.appendChild(pokemonCard);
            }
        }
    };

    const createPokemonCard = (pokemonData) => {
        const card = document.createElement('div');
        card.classList.add('pokemon-card');
        card.dataset.name = pokemonData.name;
        card.innerHTML = `
            <img src="${pokemonData.sprites.front_default}" alt="${pokemonData.name}">
            <p>${pokemonData.name.charAt(0).toUpperCase() + pokemonData.name.slice(1)}</p>
        `;
        card.addEventListener('click', () => addPokemonToTeam(pokemonData));
        return card;
    };

    const addPokemonToTeam = (pokemonData) => {
        const emptySlotIndex = team.findIndex(slot => slot === null);
        if (emptySlotIndex !== -1) {
            const canMegaEvolve = megaEvolutions.hasOwnProperty(pokemonData.name);
            team[emptySlotIndex] = {
                ...pokemonData,
                originalData: JSON.parse(JSON.stringify(pokemonData)),
                gender: 'male',
                canMegaEvolve,
                isMega: false
            };
            renderTeam();
        } else {
            alert('Your team is full!');
        }
    };

    const removePokemonFromTeam = (index) => {
        team[index] = null;
        renderTeam();
    };

    const changeGender = (index, gender) => {
        if (team[index]) {
            team[index].gender = gender;
        }
    };

    const renderTeam = () => {
        teamSlotsContainer.innerHTML = '';
        team.forEach((pokemon, index) => {
            const slot = document.createElement('div');
            slot.classList.add('team-slot');
            if (pokemon) {
                let megaEvolveUI = '';
                if (pokemon.canMegaEvolve) {
                    const megaOptions = megaEvolutions[pokemon.name];
                    const isChecked = pokemon.isMega ? 'checked' : '';
                    const selectDisplay = pokemon.isMega ? 'inline-block' : 'none';
                    if (megaOptions.length > 1) {
                        megaEvolveUI = `
                            <div class="mega-evolve">
                                <label><input type="checkbox" class="mega-checkbox" data-index="${index}" ${isChecked}> Mega Evolve</label>
                                <select class="mega-select" data-index="${index}" style="display:${selectDisplay};">
                                    ${megaOptions.map(option => {
                                        const megaNameFromData = pokemon.megaData ? pokemon.megaData.name.toLowerCase() : '';
                                        const selected = megaNameFromData === option.toLowerCase() ? 'selected' : '';
                                        return `<option value="${option}" ${selected}>${option.split('-').slice(2).join(' ')}</option>`
                                    }).join('')}
                                </select>
                            </div>
                        `;
                    } else {
                        megaEvolveUI = `
                            <div class="mega-evolve">
                                <label><input type="checkbox" class="mega-checkbox" data-index="${index}" ${isChecked}> Mega Evolve</label>
                            </div>
                        `;
                    }
                }

                slot.innerHTML = `
                    <img src="${pokemon.sprites.front_default}" alt="${pokemon.name}">
                    <p>${pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1)}</p>
                    <div class="pokemon-info">
                        <p>Gen: ${pokemon.generation.replace(/-/g, ' ').toUpperCase()}</p>
                        <div class="types">
                            ${pokemon.types.map(typeInfo => `<span class="type-badge" style="background-color: ${typeColors[typeInfo.type.name]}">${typeInfo.type.name}</span>`).join('')}
                        </div>
                    </div>
                    <div class="gender-selector">
                        <label><input type="radio" name="gender-${index}" value="male" ${pokemon.gender === 'male' ? 'checked' : ''}> M</label>
                        <label><input type="radio" name="gender-${index}" value="female" ${pokemon.gender === 'female' ? 'checked' : ''}> F</label>
                    </div>
                    ${megaEvolveUI}
                `;
                slot.querySelector('.gender-selector').addEventListener('change', (e) => changeGender(index, e.target.value));
                
                if (pokemon.canMegaEvolve) {
                    const megaCheckbox = slot.querySelector('.mega-checkbox');
                    megaCheckbox.addEventListener('change', (e) => {
                        toggleMegaEvolution(index, e.target.checked);
                        const megaSelect = slot.querySelector('.mega-select');
                        if (megaSelect) {
                            megaSelect.style.display = e.target.checked ? 'inline-block' : 'none';
                        }
                    });

                    const megaSelect = slot.querySelector('.mega-select');
                    if (megaSelect) {
                        megaSelect.addEventListener('change', (e) => {
                            if (megaCheckbox.checked) {
                                toggleMegaEvolution(index, true, e.target.value);
                            }
                        });
                    }
                }


                slot.addEventListener('click', (e) => {
                    if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'LABEL' && e.target.tagName !== 'SELECT') {
                        removePokemonFromTeam(index);
                    }
                });
            } else {
                slot.innerHTML = '<p>?</p>';
            }
            teamSlotsContainer.appendChild(slot);
        });
        analyzeTeam();
    };

    const analyzeTeam = () => {
        const allTeamTypes = team.filter(p => p).flatMap(p => p.fullTypes);
        const uniqueOffensiveTypes = [...new Set(allTeamTypes.flatMap(t => t.damage_relations.double_damage_to.map(type => type.name)))];
        const teamResistances = {};
        const teamImmunities = {};

        allTeamTypes.forEach(typeData => {
            typeData.damage_relations.half_damage_from.forEach(t => teamResistances[t.name] = (teamResistances[t.name] || 0) + 1);
            typeData.damage_relations.no_damage_from.forEach(t => teamImmunities[t.name] = (teamImmunities[t.name] || 0) + 1);
        });

        renderAnalysis(typeCoverageContainer, uniqueOffensiveTypes);
        renderAnalysis(resistancesContainer, Object.keys(teamResistances));
        renderAnalysis(immunitiesContainer, Object.keys(teamImmunities));
    };

    const renderAnalysis = (container, types) => {
        container.innerHTML = '';
        types.forEach(type => {
            const badge = document.createElement('span');
            badge.classList.add('type-badge');
            badge.style.backgroundColor = typeColors[type];
            badge.textContent = type;
            container.appendChild(badge);
        });
    };

    const toggleMegaEvolution = async (index, isMega, megaForm = null) => {
        const pokemon = team[index];
        if (!pokemon) return;

        pokemon.isMega = isMega;

        if (isMega) {
            const megaName = megaForm || megaEvolutions[pokemon.name][0];
            const megaData = await fetchPokemonData(megaName.toLowerCase());
            if (megaData) {
                pokemon.megaData = megaData;
                pokemon.sprites = megaData.sprites;
                pokemon.types = megaData.types;
                pokemon.fullTypes = megaData.fullTypes;
            }
        } else {
            const originalData = pokemon.originalData;
            if (originalData) {
                pokemon.sprites = originalData.sprites;
                pokemon.types = originalData.types;
                pokemon.fullTypes = originalData.fullTypes;
                delete pokemon.megaData;
            }
        }
        renderTeam();
    };


    displayPokemon();
    renderTeam();
});
