# API
## Functions

<dl>
<dt><a href="#checkClientsIds">checkClientsIds(usedClientId, clientsIds)</a></dt>
<dd><p>Verifies that every defined client ids are the same.
 Some may be undefined since sometimes several sources
 can be used but ain&#39;t necessary defined. We just need
 to ensure every clients ids that could have been used
 are equal.</p>
</dd>
<dt><a href="#toUsableClientId">toUsableClientId(clientsIds)</a> ⇒</dt>
<dd><p>Pick a usable client id from different sources</p>
</dd>
<dt><a href="#parseOAuth2Scope">parseOAuth2Scope()</a></dt>
<dd><p>Splits a scope into its scope tokens</p>
</dd>
<dt><a href="#stringifyScopes">stringifyScopes()</a></dt>
<dd><p>Join scopes into scope tokens</p>
</dd>
<dt><a href="#filterScopes">filterScopes()</a></dt>
<dd><p>Filter scopes tokens to become valid ones</p>
</dd>
<dt><a href="#collectScopesFromAPI">collectScopesFromAPI()</a></dt>
<dd><p>Collects all scopes tokens from an Open API</p>
</dd>
</dl>

<a name="checkClientsIds"></a>

## checkClientsIds(usedClientId, clientsIds)
Verifies that every defined client ids are the same.
 Some may be undefined since sometimes several sources
 can be used but ain't necessary defined. We just need
 to ensure every clients ids that could have been used
 are equal.

**Kind**: global function  

| Param | Description |
| --- | --- |
| usedClientId | The usaed client id |
| clientsIds | All candidates ids from different sources |

<a name="toUsableClientId"></a>

## toUsableClientId(clientsIds) ⇒
Pick a usable client id from different sources

**Kind**: global function  
**Returns**: A usable client id  

| Param | Description |
| --- | --- |
| clientsIds | Every candidates clients ids |

<a name="parseOAuth2Scope"></a>

## parseOAuth2Scope()
Splits a scope into its scope tokens

**Kind**: global function  
<a name="stringifyScopes"></a>

## stringifyScopes()
Join scopes into scope tokens

**Kind**: global function  
<a name="filterScopes"></a>

## filterScopes()
Filter scopes tokens to become valid ones

**Kind**: global function  
<a name="collectScopesFromAPI"></a>

## collectScopesFromAPI()
Collects all scopes tokens from an Open API

**Kind**: global function  
