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
    <div class="settings">
        <div class="header">
            <h2>{{ t( "title" ) }}</h2>
            <button
                type="button"
                class="close-button"
                @click="$emit('close')"
            >x</button>
        </div>
        <hr class="divider" />
        <section>
            <fieldset>
                <legend>{{ t( "generalSettings" ) }}</legend>
                <div class="wrapper toggle">
                    <label class="label">{{ t( "showHelpPanel" ) }}</label>
                    <toggle-button
                        v-model="displayHelpPanel"
                        sync
                    />
                </div>
                <div class="wrapper toggle">
                    <label class="label">{{ t( "showWelcomeOnStartup" ) }}</label>
                    <toggle-button
                        v-model="showHelpOnStartup"
                        sync
                    />
                </div>
            </fieldset>
            <fieldset>
                <legend>{{ t( "trackerSettings" ) }}</legend>
                <div class="wrapper select">
                    <label class="label">{{ t( "parameterInputFormat" ) }}</label>
                    <select-box
                        v-model="paramFormatType"
                        :options="paramFormatOptions"
                        class="param-select"
                    />
                </div>
                <div class="wrapper toggle">
                    <label class="label">{{ t( "followPlayback" ) }}</label>
                    <toggle-button
                        v-model="trackFollow"
                        sync
                    />
                </div>
                <div
                    v-if="canShowAnalysers"
                    class="wrapper toggle"
                >
                    <label class="label">{{ t( "showAnalysers" ) }}</label>
                    <toggle-button
                        v-model="showTrackAnalysers"
                        sync
                    />
                </div>
                <div class="wrapper toggle">
                    <label class="label">{{ t( "usePatternOrders" ) }}</label>
                    <toggle-button
                        v-model="usePatternOrders"
                        :disabled="!canUseOrders"
                        sync
                    />
                </div>
            </fieldset>
        </section>
        <section id="midiSetup" v-if="hasMidiSupport">
            <fieldset>
                <legend>{{ t( "midiSetup" ) }}</legend>
                <div class="pane">
                    <button
                        v-if="!midiConnected"
                        type="button"
                        @click="connectMidiDevices"
                    >{{ t( "midiConnectToAPI" ) }}</button>
                    <button
                        v-else
                        type="button"
                        @click="openMIDIPresetManager"
                    >{{ t( "manageMidiPresets" ) }}</button>
                    <div class="wrapper select">
                        <label class="midi-select-label">{{ t( "deviceSelectLabel" ) }}</label>
                        <select-box
                            v-model="portNumber"
                            :options="midiDeviceOptions"
                            :disabled="!midiConnected"
                            class="param-select"
                        />
                    </div>
                </div>
                <div class="pane">
                    <p class="description">{{ t( "midiDescription" ) }}</p>
                </div>
            </fieldset>
        </section>
    </div>
</template>

<script lang="ts">
import { type ComposerTranslation, useI18n } from "vue-i18n";
import { mapActions, mapState, mapGetters, mapMutations } from "vuex";
import { zMIDI } from "zmidi";
import ToggleButton from "@/components/third-party/vue-js-toggle-button/ToggleButton.vue";
import SelectBox from "@/components/forms/select-box.vue";
import { isMobile } from "@/definitions/layout";
import ModalWindows from "@/definitions/modal-windows";
import MIDIService from "@/services/midi-service";
import PubSubMessages from "@/services/pubsub/messages";
import { PROPERTIES } from "@/store/modules/settings-module";

import messages from "./messages.json";

export default {
    components: {
        SelectBox,
        ToggleButton,
    },
    setup(): { t: ComposerTranslation } {
        const { t } = useI18n({ messages });
        return { t };
    },
    computed: {
        ...mapState({
            midiPortNumber : state => state.midi.midiPortNumber,
            midiDeviceList : state => state.midi.midiDeviceList,
            midiConnected  : state => state.midi.midiConnected,
        }),
        ...mapGetters([
            "activeSong",
            "displayHelp",
            "displayWelcome",
            "followPlayback",
            "hasMidiSupport",
            "midiMessageHandler",
            "paramFormat",
            "showAnalysers",
            "useOrders",
        ]),
        canUseOrders(): boolean {
            return this.activeSong.patterns.length === this.activeSong.order.length;
        },
        canShowAnalysers(): boolean {
            return !isMobile();
        },
        displayHelpPanel: {
            get(): boolean {
                return this.displayHelp;
            },
            set( value: boolean ): void {
                this.saveSetting({ name: PROPERTIES.DISPLAY_HELP, value });
            }
        },
        paramFormatType: {
            get(): boolean {
                return this.paramFormat;
            },
            set( value: boolean ): void {
                this.saveSetting({ name: PROPERTIES.INPUT_FORMAT, value });
            }
        },
        trackFollow: {
            get(): boolean {
                return this.followPlayback;
            },
            set( value: boolean ): void {
                this.saveSetting({ name: PROPERTIES.FOLLOW_PLAYBACK, value });
            }
        },
        showTrackAnalysers: {
            get(): boolean {
                return this.showAnalysers;
            },
            set( value: boolean ): void {
                this.saveSetting({ name: PROPERTIES.SHOW_ANALYSERS, value });
            },
        },
        showHelpOnStartup: {
            get(): boolean {
                return this.displayWelcome;
            },
            set( value: boolean ): void {
                this.saveSetting({ name: PROPERTIES.DISPLAY_WELCOME, value });
            }
        },
        usePatternOrders: {
            get(): boolean {
                return this.useOrders;
            },
            set( value: boolean ): void {
                this.saveSetting({ name: PROPERTIES.USE_ORDERS, value });
            },
        },
        portNumber: {
            get(): number {
                return this.midiPortNumber;
            },
            set( value: number ): void {
                this.setMidiPortNumber( value );
            }
        },
        paramFormatOptions(): { label: string, value: string }[] {
            return [
                { label: this.t( "hex" ), value: "hex" },
                { label: this.t( "pct" ), value: "pct" }
            ];
        },
        midiDeviceOptions(): { label: string, value: string }[] {
            if ( !this.midiDeviceList.length ) {
                return [{ label: this.t( "connectDevice" ), value: "-1" }];
            }
            return this.midiDeviceList.map(({ title, port }) => ({
                label: title,
                value: port,
            }));
        },
    },
    watch: {
        portNumber( value: number ): void {
            // first clean up all old listeners
            let amountOfPorts = zMIDI.getInChannels().length;

            while ( amountOfPorts-- ) {
                zMIDI.removeMessageListener( amountOfPorts );
            }
            // add listener and bind root store to MIDI event handler
            zMIDI.addMessageListener( value, MIDIService.handleMIDIMessage );

            const device = zMIDI.getInChannels()[ value ];
            this.showNotification({ message:
                this.t( "midiEnabled", { device: `${device.manufacturer} ${device.name}` })
            });
            this.saveDevice( device.id );
        },
        midiConnected( _value: boolean ): void {
            this.loadPreviousDevice();
        },
    },
    unmounted(): void {
        if ( this.changeListener ) {
            zMIDI.removeChangeListener( this.changeListener );
        }
    },
    methods: {
        ...mapActions([
            "loadPreviousDevice",
            "saveDevice",
        ]),
        ...mapMutations([
            "saveSetting",
            "showNotification",
            "createMidiDeviceList",
            "setMidiPortNumber",
            "openModal",
            "publishMessage",
        ]),
        connectMidiDevices(): void {
            zMIDI.connect()
                 .then( this.handleMIDIconnectSuccess )
                 .catch( this.handleMIDIconnectFailure );
        },
        handleMIDIconnectSuccess( inputs: WebMidi.MIDIInput[] ): void {
            // add status change listener to handle device connection events
            if ( !this.changeListener ) {
                this.changeListener = this.handleMIDIconnectSuccess.bind( this );
                zMIDI.addChangeListener( this.changeListener );
            }
            this.createMidiDeviceList( inputs );
            if ( inputs.length === 0 ) {
                this.showNotification({ message: this.t( "noMidiDevices" )});
                return;
            }
            this.publishMessage( PubSubMessages.MIDI_CONNECTED );
        },
        handleMIDIconnectFailure(): void {
            this.showNotification({ title: this.t( "error" ), message: this.t( "midiFailure" ) });
        },
        openMIDIPresetManager(): void {
            this.openModal( ModalWindows.MIDI_PRESET_MANAGER );
        },
    }
};
</script>

<style lang="scss" scoped>
@use "sass:math";

@use "@/styles/_mixins";
@use "@/styles/_variables";
@use "@/styles/forms";
@use "@/styles/typography";

$width: 550px;
$height: 575px;

.settings {
    @include mixins.editorComponent();
    @include mixins.overlay();

    & {
        padding: variables.$spacing-small variables.$spacing-large;
    }

    .divider {
        width: calc(100% + #{variables.$spacing-large * 2});
        margin-left: -( variables.$spacing-large );
        margin-bottom: variables.$spacing-medium;
    }

    .label {
        min-width: 225px;
        display: inline-block;
    }

    .midi-select-label {
        @include typography.toolFont();
        padding: variables.$spacing-small 0;
    }

    @include mixins.componentIdeal( $width, $height ) {
        @include mixins.centeredOverlay();
        width: $width;
        height: fit-content;

        .pane {
            display: inline-block;
            vertical-align: top;
            width: 50%;

            .description {
                @include typography.bodyText();
                margin-top: 0;
            }
        }

        .wrapper.select {
            display: flex;
            align-items: center;
        }
    }

    @include mixins.componentFallback( $width, $height ) {
        @include mixins.verticalScrollOnMobile();
    }
}

.wrapper.toggle {
    margin: variables.$spacing-small 0;
}

#midiSetup {
    .wrapper {
        label, select {
            display: block;
        }
        select {
            @include mixins.truncate();
            width: 100%;
            
            option {
                width: inherit;
                text-overflow: ellipsis;
                overflow: hidden;
            }
        }
        &.select {
            flex-direction: column;
            align-items: unset;
        }
    }
}

.param-select {
    width: 200px;
}
</style>
