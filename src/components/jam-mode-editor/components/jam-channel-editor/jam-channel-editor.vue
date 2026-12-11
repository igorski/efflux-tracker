/**
 * The MIT License (MIT)
 *
 * Igor Zinken 2023-2026 - https://www.igorski.nl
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
    <div
        class="jam-channel-editor"
        :class="{
            'jam-channel-editor--selected': isSelected,
        }"
        @click="setSelectedInstrument( instrumentIndex )"
    >
        <div class="jam-channel-editor__header">
            <h3 class="jam-channel-editor__header-title">{{ instrumentName }}</h3>
            <div class="jam-channel-editor__header-actions">
                <button
                    :title="t('mute')"
                    type="button"
                    class="jam-channel-editor__header-ghost-button"
                    :class="{
                        'jam-channel-editor__header-ghost-button--highlight': instrument.muted
                    }"
                    @click.stop="toggleMute()"
                >M</button>
                <button
                    :title="t('solo')"
                    type="button"
                    class="jam-channel-editor__header-ghost-button"
                    :class="{
                        'jam-channel-editor__header-ghost-button--highlight': instrument.solo
                    }"
                    @click.stop="toggleSolo()"
                >S</button>
                <button
                    :title="t( jamProps.locked ? 'unlockPattern' : 'lockPattern')"
                    type="button"
                    class="jam-channel-editor__header-icon-button lock-button"
                    :class="{
                        'lock-button--locked': jamProps.locked
                    }"
                    @click.stop="togglePatternLock()"
                >
                    <img v-if="jamProps.locked" src="@/assets/icons/icon-locked.svg" :alt="t('unlockPattern')" />
                    <img v-else src="@/assets/icons/icon-unlocked.svg" :alt="t('lockPattern')" />
                </button>
                <button
                    :title="t('editInstrument')"
                    type="button"
                    class="jam-channel-editor__header-button settings-icon"
                    @click.stop="openInstrumentEditor()"
                ><img src="@/assets/icons/icon-settings.svg" /></button>
            </div>
        </div>
        <!-- as we don't render silent waveforms, we can hard code the oscillator-index -->
        <!-- 512 x 200 is default waveform size -->
        <waveform-display
            :instrument-index="instrumentIndex"
            :oscillator-index="0"
            :editable="false"
            :show-oscilloscope="applicationFocused"
            :render-waveform-on-silence="false"
            :width="275"
            :height="107"
            :stroke-size="3"
            class="waveform-display"
        />
        <piano-roll-lite
            class="piano-roll-display"
            :channel="channel"
            :pattern-index="activePatternIndex"
            :is-selected="isSelected"
        />
        <div class="jam-channel-editor__patterns">
            <div
                v-for="(_pattern, index) in channel.patterns"
                :key="`p_${index}`"
                role="button"
                class="jam-channel-editor__patterns-button"
                :class="{
                    'jam-channel-editor__patterns-button--playing'  : index === activePatternIndex,
                    'jam-channel-editor__patterns-button--queued'   : index === nextPatternIndex && nextPatternIndex !== activePatternIndex,
                    'jam-channel-editor__patterns-button--disabled' : jamProps.locked,
                }"
                @click.stop="handlePatternClick( index )"
            >
                {{ index + 1 }}
            </div>
        </div>
    </div>
</template>

<script lang="ts">
import { type ComposerTranslation, useI18n } from "vue-i18n";
import { mapState, mapGetters, mapMutations } from "vuex";
import WaveformDisplay from "@/components/waveform-display/waveform-display.vue";
import ModalWindows from "@/definitions/modal-windows";
import muteChannel from "@/model/actions/channel-mute";
import soloChannel from "@/model/actions/channel-solo";
import { enqueueState } from "@/model/factories/history-state-factory";
import { type Instrument } from "@/model/types/instrument";
import { type JamChannelSequencerProps } from "@/model/types/jam";
import PianoRollLite from "../piano-roll-lite/piano-roll-lite.vue";
import { getInstrumentName } from "@/utils/string-util";
import messages from "./messages.json";

export default {
    components: {
        PianoRollLite,
        WaveformDisplay,
    },
    props: {
        channel: {
            type: Object, /* type JamChannel */
            required: true,
        },
    },
    setup(): { t: ComposerTranslation } {
        const { t } = useI18n({ messages });
        return { t };
    },
    computed: {
        ...mapState({
            jam : state => state.sequencer.jam,
            selectedInstrument : state => state.editor.selectedInstrument,
            applicationFocused: state => state.applicationFocused,
        }),
        ...mapGetters([
            "activeSong",
        ]),
        jamProps(): JamChannelSequencerProps {
            return this.jam[ this.instrumentIndex ];
        },
        activePatternIndex(): number {
            return this.jamProps.activePatternIndex;
        },
        nextPatternIndex(): number {
            return this.jamProps.nextPatternIndex;
        },
        instrumentIndex(): number {
            return this.channel.index;
        },
        instrument(): Instrument {
            return this.activeSong.instruments[ this.instrumentIndex ];
        },
        instrumentName(): string {
            return getInstrumentName( this.instrument );
        },
        isSelected(): boolean {
            return this.selectedInstrument === this.instrumentIndex;
        },
    },
    methods: {
        ...mapMutations([
            "openModal",
            "invalidateChannelCache",
            "setJamChannelLock",
            "setJamChannelPosition",
            "setSelectedInstrument",
        ]),
        toggleMute(): void {
            enqueueState( `param_${this.instrumentIndex}_muted`,
                muteChannel( this.$store, this.instrumentIndex, !this.instrument.muted )
            );
        },
        toggleSolo(): void {
            enqueueState( `param_${this.instrumentIndex}_solo`,
                soloChannel( this.$store, this.instrumentIndex, !this.instrument.solo )
            );
        },
        togglePatternLock(): void {
            this.setJamChannelLock({ instrumentIndex: this.instrumentIndex, locked: !this.jamProps.locked });
        },
        openInstrumentEditor(): void {
            this.setSelectedInstrument( this.instrumentIndex );
            this.openModal( ModalWindows.JAM_MODE_INSTRUMENT_EDITOR );
        },
        handlePatternClick( index: number ): void {
            this.setJamChannelPosition({ instrumentIndex: this.instrumentIndex, patternIndex: index });
            this.invalidateChannelCache({ song: this.activeSong });
        },
    },
};
</script>

<style lang="scss" scoped>
@use "@/styles/_colors";
@use "@/styles/_variables";
@use "@/styles/_mixins";
@use "@/styles/animation";
@use "@/styles/forms";
@use "@/styles/transporter";
@use "@/styles/typography";

$button-width: 32px;
$button-height: 26px;

@mixin controlButton() {
    width: 24px;
    height: 24px;
    border: 1px solid colors.$color-editor-background;
    border-radius: 0;
    margin: 0 variables.$spacing-xxsmall 0 0;
}

.jam-channel-editor {
    position: relative;
    display: inline-block;
    border: variables.$spacing-xxsmall solid colors.$color-form-background; // color matches editor background
    border-bottom-width: variables.$spacing-xsmall;
    padding: 0 variables.$spacing-medium variables.$spacing-small;
    box-sizing: border-box;
    background-color: colors.$color-jam-channel-background;

    @include mixins.large() {
        width: variables.$jam-channel-editor-width;
        border-top: none;
    }

    @include mixins.mobile() {
        width: 100%;
        border-left: none;
    }

    &--selected {
        background-color: #b6b6b6;
        color: colors.$color-form-background;

        button {
            border-color: colors.$color-border;
        }
    }

    &__header {
        display: flex;
        justify-content: space-between;
        align-items: center;

        &-title {
            @include typography.toolFont();
            @include mixins.truncate();
            flex: 1;
        }

        &-actions {
            display: flex;
            align-items: center;
        }

        &-icon-button {
            padding: variables.$spacing-xsmall variables.$spacing-small;
            background: transparent;
            margin-right: 0;
        }

        &-ghost-button {
            @include controlButton();
            padding: 0;
            background: transparent;

            &--highlight {
                background-color: colors.$color-4;
                border: 0;
            }
        }

        &-button {
            padding: variables.$spacing-xsmall variables.$spacing-small;
            border-radius: 50%;
            display: flex;
            align-items: center;
        }
    }


    &__patterns {
        display: flex;
        flex-direction: row;
        justify-content: space-between;

        &-button {
            cursor: pointer;
            position: relative;
            width: $button-width;
            box-sizing: border-box;
            text-align: center;
            padding: variables.$spacing-xxsmall 0;
            border: 1px solid colors.$color-border;
            // border-radius: 3px;
            @include typography.toolFont();

            &:hover {
                background-color: colors.$color-2;
                color: #000;
            }

            &--queued {
                @include animation.animationBlink( .5s );
                background-color: colors.$color-4;
                color: #000;
            }

            &--playing {
                background-color: colors.$color-5 !important;
                color: #000 !important;
            }

            &--disabled {
                @include mixins.noEvents();
                background-color: #666;
                color: #333;
            }
        }
    }
}

.lock-button {
    @include controlButton();
    padding: variables.$spacing-xxsmall variables.$spacing-xxsmall;

    &--locked {
        border: none;
    }
}

.settings-icon {
    @include transporter.transportIconButton();
    @include controlButton();
    background: none;
    padding: variables.$spacing-xsmall;
    margin: 0;
}

.waveform-display {
    margin: -#{variables.$spacing-xsmall} 0 -#{variables.$spacing-small};
}

.piano-roll-display {
    margin-bottom: #{variables.$spacing-medium - variables.$spacing-xsmall};
}
</style>