// SPDX-License-Identifier: GPL-3.0-or-later

import Clutter from 'gi://Clutter';
import St from 'gi://St';

// St.BoxLayout gained orientation in GNOME 48; vertical was removed in 51.
export function verticalLayout() {
    return St.BoxLayout.find_property('orientation')
        ? { orientation: Clutter.Orientation.VERTICAL }
        : { vertical: true };
}
