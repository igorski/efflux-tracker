/**
* The MIT License (MIT)
*
* Igor Zinken 2026 - https://www.igorski.nl
*
* Permission is hereby granted, free of charge, to any person obtaining a copy of
* this software and associated documentation files (the "Software"), to deal in
* the Software without restriction, including without limitation the rights to
* use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
* the Software, and to permit persons to whom the Software is furnished to do so,
* subject to the following conditions:
*
* The above copyright notice and this permission notice shall be included in all
* copies or substantial portions of the Software.
*
* THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
* IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
* FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
* COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
* IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
* CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
<template>
    <div class="pattern-track-analyser">
        <waveform-display
            :instrument-index="channelIndex"
            :oscillator-index="0"
            :editable="false"
            :render-waveform-on-silence="false"
            :width="149"
            :height="100"
            :stroke-size="2"
            show-oscilloscope
            @click="handleWaveformClick()"
        />
        <span
            class="pattern-track-analyser__title"
        >{{ title }}</span>
        <button
            type="button"
            class="pattern-track-analyser__button mute-button"
            :class="{
                'pattern-track-analyser__button--highlight': instrument.muted
            }"
            @click="toggleMute()"
        >M</button>
        <button
            type="button"
            class="pattern-track-analyser__button solo-button"
            :class="{
                'pattern-track-analyser__button--highlight': instrument.solo
            }"
            @click="toggleSolo()"
        >S</button>
    </div>
</template>

<script lang="ts">
import { mapGetters, mapMutations } from "vuex";
import WaveformDisplay from "@/components/waveform-display/waveform-display.vue";
import ModalWindows from "@/definitions/modal-windows";
import muteChannel from "@/model/actions/channel-mute";
import soloChannel from "@/model/actions/channel-solo";
import { enqueueState } from "@/model/factories/history-state-factory";
import { type Instrument } from "@/model/types/instrument";
import { getInstrumentName } from "@/utils/string-util";

export default {
    components: {
        WaveformDisplay,
    },
    props: {
        channelIndex: {
            type: Number,
            required: true,
        },
    },
    computed: {
        ...mapGetters([
            "activeSong",
        ]),
        instrument(): Instrument {
            return this.activeSong.instruments[ this.channelIndex ];
        },
        title(): string {
            return getInstrumentName( this.instrument );
        },
    },
    methods: {
        ...mapMutations([
            "openModal",
            "setSelectedInstrument",
        ]),
        handleWaveformClick(): void {
            this.setSelectedInstrument( this.channelIndex );
            this.openModal( ModalWindows.JAM_MODE_INSTRUMENT_EDITOR );
        },
        toggleMute(): void {
            enqueueState( `param_${this.channelIndex}_muted`,
                muteChannel( this.$store, this.channelIndex, !this.instrument.muted )
            );
        },
        toggleSolo(): void {
            enqueueState( `param_${this.channelIndex}_solo`,
                soloChannel( this.$store, this.channelIndex, !this.instrument.solo )
            );
        },
    },
}
</script>

<style lang="scss">
@use "@/styles/_colors";
@use "@/styles/_mixins";
@use "@/styles/_variables";
@use "@/styles/typography";

.pattern-track-analyser {
    position: relative;

    &__button {
        @include mixins.ghostButton();
        
        & {
            @include typography.toolFont();
            width: 24px;
            display: none;
            position: absolute;
            bottom: variables.$spacing-small;
            right: variables.$spacing-small;
            background: #b5b5b5;
            color: #000;
        }

        &--highlight {
            background-color: colors.$swatch-4;
            border: 0;
        }

        &:hover {
            background-color: colors.$swatch-1;
        }
    }

    &__title {
        @include typography.toolFont();
        @include mixins.truncate();
        font-size: 90%;
        width: 90%;
        position: absolute;
        left: variables.$spacing-small;
        top: variables.$spacing-xsmall;
        color: #FFF;
    }

    .mute-button {
        right: variables.$spacing-large + variables.$spacing-small;
    }

    @include mixins.actualHover() {
        .pattern-track-analyser__button {
            display: block;
        }
    }
}
</style>