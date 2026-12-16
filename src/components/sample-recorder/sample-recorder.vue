/**
 * The MIT License (MIT)
 *
 * Igor Zinken 2021-2026 - https://www.igorski.nl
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
    <div class="sample-recorder">
        <div class="header">
            <h2>{{ t( "recordInput" ) }}</h2>
            <button
                type="button"
                class="close-button"
                @click="close()"
            >x</button>
        </div>
        <hr class="divider" />
        <div class="ui">
            <div class="animation">
                <canvas
                    ref="canvas"
                    class="animation__canvas"
                    :class="{ 'animation__canvas--visible': performAnalysis }"
                    width="160"
                    height="160"
                ></canvas>
                <svg class="progress" width="200" height="200" viewPort="0 0 100 100">
                    <circle
                        class="progress__outline"
                        r="90" cx="100" cy="100" fill="transparent" stroke-dasharray="565.48" stroke-dashoffset="0"
                    ></circle>
                    <circle
                        class="progress__outline progress__outline--bar"
                        r="90" cx="100" cy="100" fill="transparent" stroke-dasharray="565.48" :stroke-dashoffset="pct"
                    ></circle>
                </svg>
                <button
                    type="button"
                    @click="isRecording ? stopRecording() : startRecording()"
                >{{ t( isRecording ? "stop" : "start" ) }}</button>
            </div>
            <select-box
                v-model="selectedInput"
                class="input-select"
                :options="availableInputs"
                :disabled="!inputs.length"
            />
        </div>
    </div>
</template>

<script lang="ts">
import { type ComposerTranslation, useI18n } from "vue-i18n";
import { mapState, mapMutations } from "vuex";
import { MediaRecorder, register } from "extendable-media-recorder";
import { connect } from "extendable-media-recorder-wav-encoder";
import SampleFactory from "@/model/factories/sample-factory";
import { getAudioContext } from "@/services/audio-service";
import { createAnalyser, supportsAnalysis } from "@/services/audio/analyser";
import { loadSample } from "@/services/audio/sample-loader";
import SelectBox from "@/components/forms/select-box.vue";
import StorageUtil from "@/utils/storage-util";
import TimeUtil from "@/utils/time-util";

import messages from "./messages.json";

const C = Math.PI * 180; // 180 == twice the circle R attribute value
const MAX_DURATION = 10000;

const STORED_INPUT_DEVICE = "Efflux_input_deviceId";

export default {
    emits: [ "close" ],
    components: {
        SelectBox,
    },
    data: () => ({
        inputs: [],
        selectedInput: 0,
        pct: C,
        isRecording: false,
        performAnalysis: false,
    }),
    setup(): { t: ComposerTranslation } {
        const { t } = useI18n({ messages });
        return { t };
    },
    computed: {
        ...mapState([
            "mediaConnected",
        ]),
        availableInputs(): { label: string, value: number }[] {
            return this.inputs
                .map(( input, index ) => ({ label: input.label || this.t( "input" ), value : index }));
        },
    },
    watch: {
        selectedInput( index: number ): void {
            const device = this.inputs[ index ];
            if ( device ) {
                try {
                    StorageUtil.setItem( STORED_INPUT_DEVICE, device.deviceId );
                } catch {} // may fail gracefully
            }
        },
    },
    async created(): Promise<void> {
        try {
            // by requesting getUserMedia we trigger permission window
            await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            // once we have permission, we immediately request the available audio inputs
            const devices = await navigator.mediaDevices.enumerateDevices();
            this.inputs = devices.filter(({ kind }) => kind === "audioinput" );

            StorageUtil.init();

            let selectInput = -1;
            if ( StorageUtil.isAvailable() ) {
                try {
                    // in case a previous session selected an input device, reselect
                    // it when it is still available

                    const savedDeviceId = await StorageUtil.getItem( STORED_INPUT_DEVICE );
                    if ( savedDeviceId ) {
                        const index = this.inputs.findIndex(({ deviceId }) => deviceId === savedDeviceId );
                        if ( index > -1 ) {
                            selectInput = index;
                        }
                    }
                } catch {} // no saved device yet, allowed to fail gracefully
            }
            if ( selectInput === -1 ) {
                selectInput = devices.findIndex(({ deviceId }) => deviceId === "default" ) ?? 0;
            }
            this.selectedInput = selectInput;
        } catch {
            this.handleError();
        }
    },
    methods: {
        ...mapMutations([
            "addSample",
            "openDialog",
            "setCurrentSample",
            "setMediaConnected",
        ]),
        async startRecording(): Promise<void> {
            try {
                if ( !this.mediaConnected ) {
                    await register( await connect());
                    this.setMediaConnected( true );
                }

                // 1. connect input device

                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: { deviceId : this.inputs[ this.selectedInput ].deviceId }
                });

                // 2. prepare analyser to monitor input

                const audioContext = getAudioContext();

                this.analyser = createAnalyser( audioContext.createMediaStreamSource( stream ), audioContext );
                this.performAnalysis = supportsAnalysis( this.analyser );

                if ( this.performAnalysis ) {
                    const sampleBuffer = new Float32Array( this.analyser.fftSize );
                    const bufferSize = sampleBuffer.length;
                    const cvs = this.$refs.canvas;
                    const ctx = cvs.getContext( "2d" );
                    const { width, height } = cvs;

                    ctx.lineWidth = 2;
                    ctx.strokeStyle = "rgb(0, 0, 0)";

                    const renderLoop = () => {
                        this.analyser.getFloatTimeDomainData( sampleBuffer );

                        ctx.clearRect( 0, 0, width, height );
                        ctx.beginPath();

                        const sliceWidth = width * 1.0 / bufferSize;
                        let x = 0;

                        for ( let i = 0; i < bufferSize; i++ ) {
                            const v = sampleBuffer[ i ] * 200.0;
                            const y = height / 2 + v;

                            if ( i === 0 ) {
                                ctx.moveTo( x, y );
                            } else {
                                ctx.lineTo( x, y );
                            }
                            x += sliceWidth;
                        }
                        ctx.lineTo( width, height / 2 );
                        ctx.stroke();

                        this.renderCycle = requestAnimationFrame( renderLoop );
                    };
                    renderLoop();
                }

                // 3. prepare media recorder to capture input

                const chunks = [];
                const mediaRecorder = new MediaRecorder( stream, { mimeType: "audio/wav" });
                mediaRecorder.addEventListener( "dataavailable", ({ data }) => {
                    if ( data.size > 0 ) {
                        chunks.push( data );
                    }
                });

                mediaRecorder.addEventListener( "stop", async () => {
                    const blob = new Blob( chunks );
                    const buffer = await loadSample( blob, audioContext );
                    const sample = SampleFactory.create( blob, buffer, TimeUtil.timestampToDate() );

                    this.addSample( sample );
                    this.setCurrentSample( sample );
                    this.close();
                });

                // 4. add recording progress listener

                const start = window.performance.now();
                const end   = start + MAX_DURATION;

                const handleProgress = now => {
                    const elapsed = ( now - start ) / MAX_DURATION;
                    this.pct = (( 1 - elapsed ) / 1 ) * C;

                    if ( !this.isRecording || now >= end ) {
                        mediaRecorder.stop();
                        stream.getTracks().forEach( track => track.stop());
                    } else {
                        window.requestAnimationFrame( handleProgress );
                    }
                };

                // 5. start recording input

                this.isRecording = true;
                mediaRecorder.start();
                handleProgress();
            } catch ( e ) {
                // @ts-expect-error 'import.meta' property not allowed, not an issue Vite takes care of it
                if ( import.meta.env.MODE !== "production" ) {
                    // eslint-disable-next-line no-console
                    console.error( e );
                }
                this.handleError();
            }
        },
        stopRecording(): void {
            this.isRecording = false;
            if ( this.performAnalysis ) {
                cancelAnimationFrame( this.renderCycle );
                this.analyser.disconnect();
            }
        },
        handleError(): void {
            this.openDialog({ type: "error", message: this.t( "errorNoDeviceAccess" ) });
            this.close();
        },
        close(): void {
            this.$emit( "close" );
        },
    },
};
</script>

<style lang="scss" scoped>
@use "@/styles/_colors";
@use "@/styles/_mixins";
@use "@/styles/_variables";
@use "@/styles/forms";

.sample-recorder {
    $width: 300px;
    $height: 325px;

    @include mixins.noSelect();
    @include mixins.boxSize();
    @include mixins.editorComponent();
    @include mixins.overlay();
    
    & {
        padding-bottom: variables.$spacing-large;
    }

    @include mixins.componentIdeal( $width, $height ) {
        @include mixins.centeredOverlay();
        width: $width;
        height: fit-content;
    }

    @include mixins.componentFallback( $width, $height ) {
        width: 100%;
        height: 100%;
    }
}

.header {
    padding: 0 variables.$spacing-medium;
}

.ui {
    text-align: center;
}

.animation {
    position: relative;
    width: 200px;
    height: 200px;
    display: inline-block;

    button {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
    }

    &__canvas {
        position: absolute;
        display: none;
        top: 20px;
        left: 20px;
        border-radius: 50%;

        &--visible {
            display: block;
        }
    }
}

.input-select {
    width: 200px;
    margin: variables.$spacing-medium 0 0;
}

.progress__outline {
    transition: stroke-dashoffset 0.1s linear;
    stroke: #666;
    stroke-width: 1em;
    transform: rotate(90deg);
    transform-origin: center;

    &--bar {
        stroke: colors.$swatch-2;
    }
}
</style>
