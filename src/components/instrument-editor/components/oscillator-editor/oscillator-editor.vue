/**
 * The MIT License (MIT)
 *
 * Igor Zinken 2016-2026 - https://www.igorski.nl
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
    <section class="instrument-oscillator-editor">
        <!-- waveform selection -->
        <div class="oscillator-waveforms">
            <select-box
                v-model="oscillatorWaveform"
                :options="availableWaveforms"
                class="vertical-middle waveform-select"
            />
            <select-box
                v-if="isSampler"
                v-model="selectedSampleName"
                :options="availableSamples"
                class="vertical-middle waveform-select"
            />
            <toggle-button
                v-model="oscillatorEnabled"
                @change="handleOscillatorEnabledChange"
                class="vertical-middle waveform-enable"
                sync
            />
        </div>
        <!-- waveform display -->
        <waveform-display
            class="waveform-display"
            :enabled="oscillatorEnabled"
            :instrument-index="instrumentIndex"
            :oscillator-index="oscillatorIndex"
            :height="145"
            :stroke-size="3"
            @invalidate="invalidate()"
        />
        <section class="oscillator-props">
            <!-- oscillator tuning and volume -->
            <div class="tuning-editor instrument-parameters">
                <h2>{{ t( "oscillatorTuning" ) }}</h2>
                <assignable-range-control
                    v-model.number="oscillatorDetune"
                    :param-id="MIDI_ASSIGNABLE.OSCILLATOR_DETUNE"
                    :opt-data="oscillatorIndex"
                    :label="t('detuneLabel')"
                    class="padded"
                />
                <assignable-range-control
                    v-model.number="oscillatorOctaveShift"
                    :param-id="MIDI_ASSIGNABLE.OSCILLATOR_OCT_SHIFT"
                    :opt-data="oscillatorIndex"
                    :label="t('octaveShiftLabel')"
                    :disabled="!supportsExtendedPitch"
                />
                <assignable-range-control
                    v-model.number="oscillatorFineShift"
                    :param-id="MIDI_ASSIGNABLE.OSCILLATOR_FINE_SHIFT"
                    :opt-data="oscillatorIndex"
                    :label="t('fineShiftLabel')"
                    :disabled="!supportsExtendedPitch"
                />
                <assignable-range-control
                    v-model.number="oscillatorVolume"
                    :param-id="MIDI_ASSIGNABLE.OSCILLATOR_VOLUME"
                    :opt-data="oscillatorIndex"
                    :label="t('volumeLabel')"
                />
            </div>
            <!-- envelopes -->
            <div class="envelope-editor instrument-parameters">
                <ul class="tab-list">
                    <li
                        :class="{ active: activeEnvelopeTab === 0 }"
                        @click="activeEnvelopeTab = 0">
                        {{ t( "amplitudeEnvelope" ) }}
                    </li>
                    <li
                        :class="{ active: activeEnvelopeTab === 1 }"
                        @click="activeEnvelopeTab = 1">
                        {{ t( "pitchEnvelope" ) }}
                    </li>
                </ul>
                <!-- amplitude envelope -->
                <div
                    class="tabbed-content adsr-editor"
                    :class="{ active: activeEnvelopeTab === 0 }"
                >
                    <assignable-range-control
                        v-model.number="amplitudeAttack"
                        :param-id="MIDI_ASSIGNABLE.ADSR_ATTACK"
                        :opt-data="oscillatorIndex"
                        :label="t('attack')"
                    />
                    <assignable-range-control
                        v-model.number="amplitudeDecay"
                        :param-id="MIDI_ASSIGNABLE.ADSR_DECAY"
                        :opt-data="oscillatorIndex"
                        :label="t('decay')"
                    />
                    <assignable-range-control
                        v-model.number="amplitudeSustain"
                        :param-id="MIDI_ASSIGNABLE.ADSR_SUSTAIN"
                        :opt-data="oscillatorIndex"
                        :label="t('sustain')"
                    />
                    <assignable-range-control
                        v-model.number="amplitudeRelease"
                        :param-id="MIDI_ASSIGNABLE.ADSR_RELEASE"
                        :opt-data="oscillatorIndex"
                        :label="t('release')"
                    />
                </div>
                <!-- pitch envelope -->
                <div
                    class="tabbed-content adsr-editor"
                    :class="{ active: activeEnvelopeTab === 1 }"
                >
                    <assignable-range-control
                        v-model.number="pitchRange"
                        :param-id="MIDI_ASSIGNABLE.PITCH_RANGE"
                        :opt-data="oscillatorIndex"
                        :label="t('range')"
                    />
                    <assignable-range-control
                        v-model.number="pitchAttack"
                        :param-id="MIDI_ASSIGNABLE.PITCH_ATTACK"
                        :opt-data="oscillatorIndex"
                        :label="t('attack')"
                    />
                    <assignable-range-control
                        v-model.number="pitchDecay"
                        :param-id="MIDI_ASSIGNABLE.PITCH_DECAY"
                        :opt-data="oscillatorIndex"
                        :label="t('decay')"
                    />
                    <assignable-range-control
                        v-model.number="pitchSustain"
                        :param-id="MIDI_ASSIGNABLE.PITCH_SUSTAIN"
                        :opt-data="oscillatorIndex"
                        :label="t('sustain')"
                    />
                    <assignable-range-control
                        v-model.number="pitchRelease"
                        :param-id="MIDI_ASSIGNABLE.PITCH_RELEASE"
                        :opt-data="oscillatorIndex"
                        :label="t('release')"
                    />
                </div>
            </div>
        </section>
    </section>
</template>

<script lang="ts">
import { type ComposerTranslation, useI18n } from "vue-i18n";
import { mapGetters } from "vuex";
import ToggleButton from "@/components/third-party/vue-js-toggle-button/ToggleButton.vue";
import ControllerEditor from "@/components/instrument-editor/mixins/controller-editor";
import SelectBox from "@/components/forms/select-box.vue";
import WaveformDisplay from "@/components/waveform-display/waveform-display.vue";
import OscillatorTypes from "@/definitions/oscillator-types";
import AudioService from "@/services/audio-service";
import { MIDI_ASSIGNABLE, TUNING_PROPERTIES } from "@/services/audio/param-controller";
import { enqueueState } from "@/model/factories/history-state-factory";
import { type InstrumentOscillator } from "@/model/types/instrument";
import { type Sample, PlaybackType } from "@/model/types/sample";
import { clone } from "@/utils/object-util";
import messages from "./messages.json";

export default {
    emits: [ "invalidate" ],
    components: {
        SelectBox,
        ToggleButton,
        WaveformDisplay,
    },
    mixins: [ ControllerEditor ],
    props: {
        instrumentIndex: {
            type: Number,
            required: true,
        },
        oscillatorIndex: {
            type: Number,
            required: true,
        },
    },
    data: () => ({
        activeEnvelopeTab: 0,
    }),
    setup(): { t: ComposerTranslation } {
        const { t } = useI18n({ messages });
        return { t };
    },
    computed: {
        ...mapGetters([
            "activeSong",
            "samples",
        ]),
        oscillator(): InstrumentOscillator {
            return this.activeSong.instruments[ this.instrumentIndex ].oscillators[ this.oscillatorIndex ];
        },
        isSampler(): boolean {
            return this.oscillator.waveform === OscillatorTypes.SAMPLE;
        },
        // generic oscillator properties
        oscillatorEnabled: {
            get(): boolean { return this.oscillator.enabled; },
            set( value: boolean ): void { this.update( "enabled", value ); }
        },
        oscillatorWaveform: {
            get(): boolean {
                return this.oscillator.waveform;
            },
            set( value: OscillatorTypes ): void {
                this.update( "waveform", value );
                if ( value === OscillatorTypes.SAMPLE && !this.oscillator.sample ) {
                    this.selectedSampleName = this.samples?.length ? this.samples[ 0 ].name : "";
                }
            }
        },
        oscillatorVolume: {
            get(): number { return this.oscillator.volume; },
            set( value: number ): void { this.update( "volume", value ); }
        },
        // oscillator tuning
        oscillatorDetune: {
            get(): number { return this.oscillator.detune; },
            set( value: number ) { this.update( "detune", value ); }
        },
        oscillatorOctaveShift: {
            get(): number { return this.oscillator.octaveShift; },
            set( value: number ): void { this.update( "octaveShift", value ); }
        },
        oscillatorFineShift: {
            get(): number { return this.oscillator.fineShift; },
            set( value: number ): void { this.update( "fineShift", value ); }
        },
        // oscillator amplitude envelopes
        amplitudeAttack: {
            get(): number { return this.oscillator.adsr.attack; },
            set( value: number ): void { this.update( "adsr", { ...this.oscillator.adsr, attack: value }); }
        },
        amplitudeDecay: {
            get(): number { return this.oscillator.adsr.decay; },
            set( value: number ): void { this.update( "adsr", { ...this.oscillator.adsr, decay: value }); }
        },
        amplitudeSustain: {
            get(): number { return this.oscillator.adsr.sustain; },
            set( value: number ): void { this.update( "adsr", { ...this.oscillator.adsr, sustain: value }); }
        },
        amplitudeRelease: {
            get(): number { return this.oscillator.adsr.release; },
            set( value: number ): void { this.update( "adsr", { ...this.oscillator.adsr, release: value }); }
        },
        // oscillator pitch envelopes
        pitchRange: {
            get(): number { return this.oscillator.pitch.range; },
            set( value: number ): void { this.update( "pitch", { ...this.oscillator.pitch, range: value }); }
        },
        pitchAttack: {
            get(): number { return this.oscillator.pitch.attack; },
            set( value: number ): void { this.update( "pitch", { ...this.oscillator.pitch, attack: value }); }
        },
        pitchDecay: {
            get(): number { return this.oscillator.pitch.decay; },
            set( value: number ): void { this.update( "pitch", { ...this.oscillator.pitch, decay: value }); }
        },
        pitchSustain: {
            get(): number { return this.oscillator.pitch.sustain; },
            set( value: number ): void { this.update( "pitch", { ...this.oscillator.pitch, sustain: value }); }
        },
        pitchRelease: {
            get(): number { return this.oscillator.pitch.release; },
            set( value: number ): void { this.update( "pitch", { ...this.oscillator.pitch, release: value }); }
        },
        availableWaveforms(): { label: string, value: OscillatorTypes }[] {
            return [
                { label: this.t( "sawtooth" ), value: OscillatorTypes.SAW },
                { label: this.t( "sine" ),     value: OscillatorTypes.SINE },
                { label: this.t( "triangle" ), value: OscillatorTypes.TRIANGLE },
                { label: this.t( "square" ),   value: OscillatorTypes.SQUARE },
                { label: this.t( "pwm" ),      value: OscillatorTypes.PWM },
                { label: this.t( "noise" ),    value: OscillatorTypes.NOISE },
                { label: this.t( "custom" ),   value: OscillatorTypes.CUSTOM },
                { label: this.t( "sample" ),   value: OscillatorTypes.SAMPLE }
            ];
        },
        availableSamples(): Sample[] {
            return this.samples.map(({ name }) => ({ label: name, value: name }));
        },
        selectedSampleName: {
            get(): string {
                return this.oscillator.sample;
            },
            set( name: string ): void {
                this.update( "sample", name );
            }
        },
        supportsExtendedPitch(): boolean {
            if ( this.oscillator.waveform === OscillatorTypes.NOISE ) {
                return false;
            }
            if ( this.isSampler ) {
                const sample = this.samples.find( sample => sample.name === this.selectedSampleName );
                if ( sample?.type !== PlaybackType.REPITCHED ) {
                    return false;
                }
            }
            return true;
        },
    },
    created(): void {
        this.MIDI_ASSIGNABLE = MIDI_ASSIGNABLE;
    },
    methods: {
        update( prop: string, value: any ): void {
            const store     = this.$store;
            const component = this;
            const { oscillatorIndex, instrumentIndex } = this;
            const orgValue = clone( this.oscillator?.[ prop ] ?? "" );

            const applyUpdate = (): void => {
                const oscillator = store.getters.activeSong.instruments[ instrumentIndex ].oscillators[ oscillatorIndex ];
               
                if ( TUNING_PROPERTIES.includes( prop )) {
                    AudioService.updateOscillator( "tuning", instrumentIndex, oscillatorIndex, oscillator );
                } else if ( prop === "volume" ) {
                    AudioService.updateOscillator( "volume", instrumentIndex, oscillatorIndex, oscillator  );
                } else if ( prop === "waveform" ) {
                    if ( !component._isDestroyed && !oscillator.enabled ) {
                        component.update( "enabled", true );
                    }
                    AudioService.updateOscillator( "waveform", instrumentIndex, oscillatorIndex, oscillator );
                }
            };
            const commit = (): void => {
                store.commit( "updateOscillator", { instrumentIndex, oscillatorIndex, prop, value });
                applyUpdate();
            };
            commit();
            this.invalidate();

            enqueueState( `osc_${instrumentIndex}_${oscillatorIndex}_${prop}`, {
                undo(): void {
                    store.commit( "updateOscillator", { instrumentIndex, oscillatorIndex, prop, value: orgValue });
                    applyUpdate();
                },
                redo: commit,
            });
        },
        handleOscillatorEnabledChange(): void {
            this.cacheOscillator();
            this.invalidate();
        },
        // propagate the changes to the AudioService
        cacheOscillator(): void {
            AudioService.updateOscillator( "waveform", this.instrumentIndex, this.oscillatorIndex, this.oscillator );
        },
        invalidate(): void {
            this.$emit( "invalidate" );
        },
    }
};
</script>

<style lang="scss" scoped>
@use "@/styles/_mixins";
@use "@/styles/_variables";
@use "@/styles/tabs";
@use "@/styles/instrument-editor";
@use "@/styles/forms";

.instrument-oscillator-editor {
    @include mixins.boxSize();
    position: relative;
    padding-top: variables.$spacing-large;

    @media screen and ( min-width: variables.$ideal-instrument-editor-width ) {
        display: inline-block;
        width: variables.$oscillator-editor-width;
        padding: (variables.$spacing-large - variables.$spacing-medium);
        border: 1px solid #666;
        border-top: 1px solid #666;
        border-bottom-left-radius: variables.$spacing-small;
        border-bottom-right-radius: variables.$spacing-small;
        border-right-style: dashed;
    }
}

.waveform-select {
    width: 178px;
    margin-right: variables.$spacing-small;
}

.waveform-enable {
    float: right;
    margin-top: variables.$spacing-xsmall;
}

.waveform-display {
    margin: variables.$spacing-xsmall 0 variables.$spacing-medium
}

.oscillator-waveforms {
    padding: variables.$spacing-xsmall 0 variables.$spacing-medium;
}

.oscillator-props {
    @include mixins.large() {
        display: flex;
        gap: variables.$spacing-medium;
    }
}

.tuning-editor {
    padding: 10px variables.$spacing-medium 21px;
    @include mixins.boxSize();
    border: 1px solid #666;
    min-height: 174px;

    .padded {
        margin-top: variables.$spacing-small;
    }
}

.envelope-editor {
    position: relative;
    flex: 1 1 auto;

    @include mixins.minWidth( variables.$ideal-instrument-editor-width ) {
        margin-top: -( variables.$spacing-medium );
    }
    
    @include mixins.mobile() {
        border: 0;
        padding: 0;
    }

    .tabbed-content {
        padding: variables.$spacing-xsmall variables.$spacing-medium variables.$spacing-medium;
        border: 1px solid #666;
        min-height: 165px;
    }

    @media screen and ( min-width: variables.$ideal-instrument-editor-width ) {
        .adsr-editor {
            padding-bottom: 0;
        }
    }
}
</style>
