/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import {
	AbstractPolicyService,
	IPolicyService,
	PolicyDefinition,
} from "../common/policy.js";
import { IStringDictionary } from "../../../base/common/collections.js";

export class NativePolicyService
	extends AbstractPolicyService
	implements IPolicyService
{
	protected async _updatePolicyDefinitions(
		policyDefinitions: IStringDictionary<PolicyDefinition>
	): Promise<void> {
	}
}
